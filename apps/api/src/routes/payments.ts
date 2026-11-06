import { FastifyPluginAsync } from 'fastify';
import crypto from 'node:crypto';
import { z } from 'zod';
import { AppError, ErrorCode } from '../lib/errors';
import { parseWith } from '../lib/validate';
import { PLAN_CATALOG, PlanType } from '../lib/plans';
import { UsersRepository } from '../repositories/users.repo';
import { AuditLogsRepository } from '../repositories/auditLogs.repo';
import { createLogger } from '../lib/logger';

const log = createLogger('payments');

const createOrderSchema = z.object({
  planId: z.enum(['compatible', 'max']),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().optional(),
  planId: z.enum(['compatible', 'max']),
});

export const paymentRoutes: FastifyPluginAsync = async (fastify) => {
  // 1. Get catalog of plans and rates
  fastify.get('/payments/plans', async () => {
    return {
      currency: 'INR',
      plans: PLAN_CATALOG,
      merchant: {
        gateway: process.env.RAZORPAY_KEY_ID ? 'razorpay' : 'sandbox',
        currency: 'INR',
        settlementAccount: 'Direct Merchant Settlement to Your Bank Account (T+1)',
      },
    };
  });

  // 2. Create order for checkout
  fastify.post('/payments/create-order', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const body = parseWith(createOrderSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(request.user!.ownerId);
    if (!user) throw new AppError(ErrorCode.UNAUTHORIZED, 'User not found');

    const planItem = PLAN_CATALOG.find((p) => p.id === body.planId);
    if (!planItem) throw new AppError(ErrorCode.BAD_REQUEST, 'Invalid plan selected');

    const priceInr = body.billingCycle === 'yearly' ? planItem.priceYearlyInr : planItem.priceMonthlyInr;
    const amountPaise = priceInr * 100;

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
          currency: 'INR',
          keyId: rzpKeyId,
          planId: body.planId,
          planName: planItem.name,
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

    // Sandbox / Test Mode (Zero friction test checkout)
    const mockOrderId = `order_sim_${crypto.randomBytes(8).toString('hex')}`;
    return {
      orderId: mockOrderId,
      amount: amountPaise,
      currency: 'INR',
      keyId: 'rzp_test_simulated_key',
      isSandbox: true,
      planId: body.planId,
      planName: planItem.name,
      user: {
        name: user.name,
        email: user.email,
      },
    };
  });

  // 3. Verify payment and upgrade user
  fastify.post('/payments/verify', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const body = parseWith(verifyPaymentSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(request.user!.ownerId);
    if (!user) throw new AppError(ErrorCode.UNAUTHORIZED, 'User not found');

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

    // Upgrade the user's plan
    await users.updatePlan(user._id, body.planId);

    // Record audit log
    const auditLogs = AuditLogsRepository.fromDb(fastify.mongo);
    await auditLogs.log({
      ownerId: user._id.toHexString(),
      action: 'signup' as any, // reuse existing action or metadata
      ipHash: crypto.createHash('sha256').update(request.ip).digest('hex'),
      metadata: {
        event: 'plan_purchased',
        plan: body.planId,
        orderId: body.orderId,
        paymentId: body.paymentId,
      },
    });

    log.info({ userId: user._id.toHexString(), plan: body.planId }, 'Successfully upgraded student plan');

    return {
      ok: true,
      plan: body.planId,
      message: `Congratulations! Your account has been upgraded to ${body.planId.toUpperCase()}.`,
    };
  });
};

