import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestApp, startTestDb, signUp } from './helpers';
import { ADMIN_EMAIL } from '../src/routes/admin';

describe('Admin Panel API & descatelaptop@gmail.com Access Control', () => {
  let ctx: Awaited<ReturnType<typeof startTestDb>>;
  let appCtx: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    ctx = await startTestDb();
    appCtx = await startTestApp(ctx.db);
  });

  afterAll(async () => {
    await appCtx.app.close();
    await ctx.client.close();
    await ctx.mongod.stop();
  });

  it('rejects unauthenticated requests to /v1/admin/stats with 401', async () => {
    const res = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/admin/stats',
    });
    expect(res.statusCode).toBe(401);
  });

  it('rejects authenticated non-admin user with 403 Forbidden', async () => {
    const userRes = await signUp(appCtx.app, 'normal.student@gmail.com');
    const token = userRes.cookies.find((c) => c.name === 'session')?.value;
    expect(token).toBeTruthy();

    const res = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/admin/stats',
      cookies: { session: token! },
    });
    expect(res.statusCode).toBe(403);
    const json = res.json();
    expect(json.error.code).toBe('FORBIDDEN');
    expect(json.error.message).toContain('descatelaptop@gmail.com');
  });

  it('allows descatelaptop@gmail.com to retrieve cluster stats, user list, and quota breakdown', async () => {
    const adminRes = await signUp(appCtx.app, ADMIN_EMAIL);
    const token = adminRes.cookies.find((c) => c.name === 'session')?.value;
    expect(token).toBeTruthy();

    const statsRes = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/admin/stats',
      cookies: { session: token! },
    });
    expect(statsRes.statusCode).toBe(200);
    const stats = statsRes.json();
    expect(stats.users.total).toBeGreaterThanOrEqual(2);
    expect(stats.system.dbEngine).toContain('MongoDB Atlas');
    expect(stats.system.resendMcpConfigured).toBe(true);

    const usersRes = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/admin/users',
      cookies: { session: token! },
    });
    expect(usersRes.statusCode).toBe(200);
    const usersData = usersRes.json();
    expect(Array.isArray(usersData.items)).toBe(true);
    expect(usersData.items.some((u: any) => u.email === ADMIN_EMAIL)).toBe(true);

    const studentItem = usersData.items.find((u: any) => u.email === 'normal.student@gmail.com');
    expect(studentItem).toBeDefined();
    expect(studentItem.quota).toBeDefined();
    expect(studentItem.quota.storage.maxBytes).toBe(100 * 1024 * 1024);
    expect(studentItem.quota.questions.maxPerDay).toBe(30);
    expect(studentItem.quota.libraries.max).toBe(3);
    expect(studentItem.quota.tests.maxPerMonth).toBe(5);
  });

  it('allows descatelaptop@gmail.com to inspect and update model configuration', async () => {
    const loginRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/signin',
      payload: { email: ADMIN_EMAIL, password: 'password1' },
    });
    const adminToken = loginRes.cookies.find((c) => c.name === 'session')?.value;
    expect(adminToken).toBeTruthy();

    // 1. Get model config
    const getRes = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/admin/model-config',
      cookies: { session: adminToken! },
    });
    expect(getRes.statusCode).toBe(200);
    const body = getRes.json();
    expect(body.config.provider).toBeDefined();
    expect(Array.isArray(body.availableOptions.geminiModels)).toBe(true);

    // 2. Change model config to gemini-1.5-pro
    const patchRes = await appCtx.app.inject({
      method: 'PATCH',
      url: '/v1/admin/model-config',
      cookies: { session: adminToken! },
      payload: {
        provider: 'gemini',
        geminiModel: 'gemini-1.5-pro',
      },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().config.provider).toBe('gemini');
    expect(patchRes.json().config.geminiModel).toBe('gemini-1.5-pro');
  });

  it('allows descatelaptop@gmail.com to promote user plan and updates their quota limits', async () => {
    const loginRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/signin',
      payload: { email: ADMIN_EMAIL, password: 'password1' },
    });
    const adminToken = loginRes.cookies.find((c) => c.name === 'session')?.value;
    expect(adminToken).toBeTruthy();

    const normalUser = await ctx.db.collection('users').findOne({ email: 'normal.student@gmail.com' });
    expect(normalUser).not.toBeNull();

    const patchRes = await appCtx.app.inject({
      method: 'PATCH',
      url: `/v1/admin/users/${normalUser!._id.toHexString()}/plan`,
      cookies: { session: adminToken! },
      payload: { plan: 'pro' },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().ok).toBe(true);

    const updatedUser = await ctx.db.collection('users').findOne({ _id: normalUser!._id });
    expect(updatedUser?.plan).toBe('pro');

    // Verify user list reflects updated Pro quota (1GB, 200 questions, 20 libraries)
    const usersRes = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/admin/users',
      cookies: { session: adminToken! },
    });
    const studentItem = usersRes.json().items.find((u: any) => u.email === 'normal.student@gmail.com');
    expect(studentItem.plan).toBe('pro');
    expect(studentItem.quota.storage.maxBytes).toBe(2 * 1024 * 1024 * 1024);
    expect(studentItem.quota.questions.maxPerDay).toBe(150);
    expect(studentItem.quota.libraries.max).toBe(15);
  });
});
