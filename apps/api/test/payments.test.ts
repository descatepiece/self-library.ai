import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestApp, startTestDb, signUp } from './helpers';

describe('Payment & 3-Tier Plan Upgrades (Free, Compatible, Max)', () => {
  let ctx: Awaited<ReturnType<typeof startTestDb>>;
  let appCtx: Awaited<ReturnType<typeof startTestApp>>;
  let studentToken: string;
  let studentId: string;

  beforeAll(async () => {
    ctx = await startTestDb();
    appCtx = await startTestApp(ctx.db);

    const userRes = await signUp(appCtx.app, 'paying.student@gmail.com');
    studentToken = userRes.cookies.find((c) => c.name === 'session')?.value!;
    studentId = userRes.json().user.id;
  });

  afterAll(async () => {
    await appCtx.app.close();
    await ctx.client.close();
    await ctx.mongod.stop();
  });

  it('GET /v1/payments/plans returns the 3 official tiers with INR pricing', async () => {
    const res = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/payments/plans',
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expect(data.currency).toBe('INR');
    expect(Array.isArray(data.plans)).toBe(true);
    expect(data.plans.length).toBe(3);

    const free = data.plans.find((p: any) => p.id === 'free');
    const compatible = data.plans.find((p: any) => p.id === 'compatible');
    const max = data.plans.find((p: any) => p.id === 'max');

    expect(free.priceMonthlyInr).toBe(0);
    expect(compatible.priceMonthlyInr).toBe(149);
    expect(max.priceMonthlyInr).toBe(349);
  });

  it('POST /v1/payments/create-order generates checkout order for Compatible plan', async () => {
    const res = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/payments/create-order',
      cookies: { session: studentToken },
      payload: { planId: 'compatible', billingCycle: 'monthly' },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.orderId).toBeDefined();
    expect(body.amount).toBe(14900); // 149 INR in paise
    expect(body.planId).toBe('compatible');
  });

  it('POST /v1/payments/verify upgrades student to Compatible plan and updates limits', async () => {
    const verifyRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/payments/verify',
      cookies: { session: studentToken },
      payload: {
        orderId: 'order_sim_test_123',
        paymentId: 'pay_sim_456',
        planId: 'compatible',
      },
    });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.json().ok).toBe(true);
    expect(verifyRes.json().plan).toBe('compatible');

    // Verify DB update
    const userDoc = await ctx.db.collection('users').findOne({ email: 'paying.student@gmail.com' });
    expect(userDoc?.plan).toBe('compatible');
  });

  it('can further upgrade student to Max Scholar plan (₹349)', async () => {
    const maxOrder = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/payments/create-order',
      cookies: { session: studentToken },
      payload: { planId: 'max', billingCycle: 'monthly' },
    });
    expect(maxOrder.statusCode).toBe(200);
    expect(maxOrder.json().amount).toBe(34900); // 349 INR in paise

    const verifyRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/payments/verify',
      cookies: { session: studentToken },
      payload: {
        orderId: maxOrder.json().orderId,
        paymentId: 'pay_sim_max_789',
        planId: 'max',
      },
    });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.json().plan).toBe('max');

    const userDoc = await ctx.db.collection('users').findOne({ email: 'paying.student@gmail.com' });
    expect(userDoc?.plan).toBe('max');
  });
});

