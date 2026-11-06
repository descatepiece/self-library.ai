import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestApp, startTestDb, signUp } from './helpers';
import { OtpsRepository } from '../src/repositories/otps.repo';
import { AuditLogsRepository } from '../src/repositories/auditLogs.repo';

describe('Phase 1 Auth Flow & Session Management', () => {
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

  it('handles Email OTP flow: request OTP, verify, issue session', async () => {
    const email = 'student.otp@example.com';

    // 1. Send OTP
    const sendRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/otp/send',
      payload: { email },
    });
    expect(sendRes.statusCode).toBe(200);
    expect(sendRes.json().ok).toBe(true);

    // Retrieve OTP from DB to test verification
    const otpsRepo = OtpsRepository.fromDb(ctx.db);
    const otpDoc = await ctx.db.collection('otps').findOne({ email });
    expect(otpDoc).not.toBeNull();

    // Bad OTP code should fail
    const badVerify = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { email, code: '000000' },
    });
    expect(badVerify.statusCode).toBe(400);

    // Test with a directly seeded valid OTP
    await otpsRepo.createOtp(email, '123456');

    // Valid OTP should log user in and set cookie
    const validVerify = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { email, code: '123456', name: 'OTP Student' },
    });
    expect(validVerify.statusCode).toBe(200);
    expect(validVerify.json().user.email).toBe(email);
    const cookie = validVerify.cookies.find((c) => c.name === 'session');
    expect(cookie?.value).toBeTruthy();

    // Verify /me with session cookie
    const meRes = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/me',
      cookies: { session: cookie!.value },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().email).toBe(email);
  });

  it('handles Google authentication payload', async () => {
    // Simulated Google ID token with encoded payload { sub, email, name }
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'google-sub-12345',
        email: 'google.student@example.com',
        name: 'Google Scholar',
      }),
    ).toString('base64url');
    const fakeIdToken = `${header}.${payload}.signature`;

    const res = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/google',
      payload: { idToken: fakeIdToken },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().user.email).toBe('google.student@example.com');
    const cookie = res.cookies.find((c) => c.name === 'session');
    expect(cookie?.value).toBeTruthy();
  });

  it('supports "logout everywhere" (signout-all) invalidating old sessions', async () => {
    // 1. Sign up user
    const signup = await signUp(appCtx.app, 'multidevice@example.com');
    const cookie1 = signup.cookies.find((c) => c.name === 'session')!;

    // 2. Active session works
    const check1 = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/me',
      cookies: { session: cookie1.value },
    });
    expect(check1.statusCode).toBe(200);

    // 3. User calls signout-all
    const logoutAll = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/signout-all',
      cookies: { session: cookie1.value },
    });
    expect(logoutAll.statusCode).toBe(200);

    // 4. Old session token MUST now fail with SESSION_EXPIRED
    const checkAfter = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/me',
      cookies: { session: cookie1.value },
    });
    expect(checkAfter.statusCode).toBe(401);
    expect(checkAfter.json().error.code).toBe('SESSION_EXPIRED');
  });

  it('records audit log entries for authentication events', async () => {
    const auditRepo = AuditLogsRepository.fromDb(ctx.db);
    const logs = await ctx.db.collection('auditLogs').find({}).toArray();
    expect(logs.length).toBeGreaterThan(0);
    const actions = logs.map((l) => l.action);
    expect(actions).toContain('signup');
  });

  it('redirects to Google OAuth consent URL when client ID is configured', async () => {
    const res = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/auth/google',
    });
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain('accounts.google.com/o/oauth2/v2/auth');
    expect(res.headers.location).toContain('client_id=');
  });

  it('handles GitHub OAuth redirect gracefully', async () => {
    const ghRes = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/auth/github',
    });
    // Redirects to github authorize URL or fallback
    expect(ghRes.statusCode).toBe(302);
    expect(ghRes.headers.location).toBeTruthy();
  });
});

