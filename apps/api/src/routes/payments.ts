import { FastifyPluginAsync } from 'fastify';
import crypto from 'node:crypto';
import { z } from 'zod';
import { AppError, ErrorCode } from '../lib/errors';
import { parseWith } from '../lib/validate';
import { PLAN_CATALOG, FESTIVE_CONFIG, PlanType } from '../lib/plans';
import { UsersRepository } from '../repositories/users.repo';
import { AuditLogsRepository } from '../repositories/auditLogs.repo';
import { PaymentsRepository } from '../repositories/payments.repo';
import { createLogger } from '../lib/logger';

const log = createLogger('payments');

const createOrderSchema = z.object({
  planId: z.enum(['compatible', 'max']),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
  promoCode: z.string().optional(),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().optional(),
  planId: z.enum(['compatible', 'max']),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
  paymentMethod: z.string().default('upi'),
  promoCode: z.string().optional(),
});

export const paymentRoutes: FastifyPluginAsync = async (fastify) => {
  // 1. Get catalog of plans, rates & active festive offers
  fastify.get('/payments/plans', async () => {
    return {
      currency: 'INR',
      festiveOffer: FESTIVE_CONFIG,
      plans: PLAN_CATALOG,
      merchant: {
        gateway: process.env.RAZORPAY_KEY_ID ? 'razorpay' : 'sandbox',
        currency: 'INR',
        name: 'Self Library Technologies',
        upiId: 'selflibrary@upi',
        settlementAccount: 'Direct Merchant Settlement to Your Bank Account (T+1)',
      },
    };
  });

  // 2. Validate Promo Code
  fastify.post('/payments/apply-promo', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const { code } = request.body as { code?: string };
    const cleanCode = (code || '').trim().toUpperCase();

    if (FESTIVE_CONFIG.enabled && (cleanCode === 'DIWALI50' || cleanCode === 'FESTIVE50')) {
      return {
        valid: true,
        code: cleanCode,
        discountPercent: 50,
        message: '🪔 Diwali 50% discount successfully applied!',
      };
    }

    if (cleanCode === 'EXAMREADY' || cleanCode === 'TOPPER') {
      return {
        valid: true,
        code: cleanCode,
        discountPercent: 20,
        message: 'Student study coupon (20% OFF) applied!',
      };
    }

    return {
      valid: false,
      code: cleanCode,
      discountPercent: 0,
      message: 'Invalid or expired coupon code.',
    };
  });

  // 3. Create order for checkout
  fastify.post('/payments/create-order', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const body = parseWith(createOrderSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(request.user!.ownerId);
    if (!user) throw new AppError(ErrorCode.UNAUTHORIZED, 'User not found');

    const planItem = PLAN_CATALOG.find((p) => p.id === body.planId);
    if (!planItem) throw new AppError(ErrorCode.BAD_REQUEST, 'Invalid plan selected');

    const isYearly = body.billingCycle === 'yearly';
    const originalPriceInr = isYearly ? (planItem.originalYearlyInr || planItem.priceYearlyInr) : (planItem.originalMonthlyInr || planItem.priceMonthlyInr);
    const discountedPriceInr = isYearly ? planItem.priceYearlyInr : planItem.priceMonthlyInr;

    const priceInr = discountedPriceInr;
    const amountPaise = priceInr * 100;
    const discountAppliedInr = Math.max(0, originalPriceInr - discountedPriceInr);

    const rzpKeyId = process.env.RAZORPAY_KEY_ID;
    const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET;

    // Real Razorpay integration if keys are provided
    if (rzpKeyId && rzpKeySecret) {
      try {
        const credentials = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString('base64');
        const res = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: `rcpt_${user._id.toHexString().slice(-8)}_${Date.now()}`,
            notes: {
              userId: user._id.toHexString(),
              planId: body.planId,
              email: user.email,
              billingCycle: body.billingCycle,
            },
          }),
        });

        if (!res.ok) {
          const errText = await res.text();
          log.error({ status: res.status, errText }, 'Razorpay order creation failed');
          throw new Error('Payment gateway error');
        }

        const rzpOrder = (await res.json()) as any;
        return {
          orderId: rzpOrder.id,
          amount: rzpOrder.amount,
          amountInr: priceInr,
          originalAmountInr: originalPriceInr,
          discountAppliedInr,
          currency: 'INR',
          keyId: rzpKeyId,
          isSandbox: false,
          planId: body.planId,
          planName: planItem.name,
          billingCycle: body.billingCycle,
          user: {
            name: user.name,
            email: user.email,
          },
        };
      } catch (err: any) {
        log.error({ err: err?.message }, 'Failed to initiate Razorpay order');
        throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, 'Payment gateway temporarily unavailable');
      }
    }

    // Sandbox / Test Mode (Zero friction realistic checkout)
    const mockOrderId = `order_sim_${crypto.randomBytes(8).toString('hex')}`;
    const upiLink = `upi://pay?pa=selflibrary@upi&pn=SelfLibrary&am=${priceInr}&cu=INR&tn=${encodeURIComponent(`${planItem.name} Study Pass`)}`;

    return {
      orderId: mockOrderId,
      amount: amountPaise,
      amountInr: priceInr,
      originalAmountInr: originalPriceInr,
      discountAppliedInr,
      currency: 'INR',
      keyId: 'rzp_test_simulated_key',
      isSandbox: true,
      planId: body.planId,
      planName: planItem.name,
      billingCycle: body.billingCycle,
      upiString: upiLink,
      user: {
        name: user.name,
        email: user.email,
      },
    };
  });

  // 4. Verify payment, upgrade user in MongoDB and store invoice
  fastify.post('/payments/verify', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const body = parseWith(verifyPaymentSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(request.user!.ownerId);
    if (!user) throw new AppError(ErrorCode.UNAUTHORIZED, 'User not found');

    const planItem = PLAN_CATALOG.find((p) => p.id === body.planId);
    const priceInr = body.billingCycle === 'yearly'
      ? (planItem?.priceYearlyInr || 999)
      : (planItem?.priceMonthlyInr || 149);

    const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET;

    // Verify real signature if real keys are used and not a simulated order
    if (rzpKeySecret && !body.orderId.startsWith('order_sim_')) {
      if (!body.signature) {
        throw new AppError(ErrorCode.BAD_REQUEST, 'Missing payment signature');
      }
      const generated = crypto
        .createHmac('sha256', rzpKeySecret)
        .update(`${body.orderId}|${body.paymentId}`)
        .digest('hex');

      if (generated !== body.signature) {
        throw new AppError(ErrorCode.BAD_REQUEST, 'Invalid payment signature');
      }
    }

    // Upgrade the user's plan in database
    await users.updatePlan(user._id, body.planId);

    const receiptNumber = `INV-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    // Record formal payment invoice in MongoDB
    const paymentsRepo = PaymentsRepository.fromDb(fastify.mongo);
    await paymentsRepo.recordPayment({
      ownerId: user._id.toHexString(),
      orderId: body.orderId,
      paymentId: body.paymentId,
      planId: body.planId,
      billingCycle: body.billingCycle ?? 'monthly',
      amountPaise: priceInr * 100,
      amountInr: priceInr,
      currency: 'INR',
      discountAppliedInr: body.billingCycle === 'yearly' ? 1000 : 150,
      promoCode: body.promoCode || 'DIWALI50',
      paymentMethod: body.paymentMethod ?? 'upi',
      status: 'completed',
      receiptNumber,
    });

    // Record audit log
    const auditLogs = AuditLogsRepository.fromDb(fastify.mongo);
    await auditLogs.log({
      ownerId: user._id.toHexString(),
      action: 'signup' as any,
      ipHash: crypto.createHash('sha256').update(request.ip).digest('hex'),
      metadata: {
        event: 'plan_purchased',
        plan: body.planId,
        orderId: body.orderId,
        paymentId: body.paymentId,
        receiptNumber,
        amountInr: priceInr,
      },
    });

    log.info({ userId: user._id.toHexString(), plan: body.planId, receiptNumber }, 'Successfully upgraded student plan');

    return {
      ok: true,
      plan: body.planId,
      receiptNumber,
      message: `Congratulations! Your account has been upgraded to ${body.planId.toUpperCase()}! All quotas and AI reasoning are now unlocked.`,
    };
  });

  // 5. Get student payment & invoice history
  fastify.get('/payments/history', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const paymentsRepo = PaymentsRepository.fromDb(fastify.mongo);
    const history = await paymentsRepo.findByOwner(request.user!.ownerId, 20);
    return {
      history: history.map((item) => ({
        id: item._id?.toHexString(),
        orderId: item.orderId,
        paymentId: item.paymentId,
        planId: item.planId,
        billingCycle: item.billingCycle,
        amountInr: item.amountInr,
        currency: item.currency,
        receiptNumber: item.receiptNumber,
        paymentMethod: item.paymentMethod,
        status: item.status,
        date: item.createdAt,
      })),
    };
  });
};

