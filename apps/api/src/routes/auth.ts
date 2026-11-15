import { FastifyPluginAsync } from 'fastify';
import crypto from 'crypto';
import { appConfig } from '../lib/config';
import { AppError, ErrorCode } from '../lib/errors';
import { hashIp } from '../lib/ids';
import { hashPassword, verifyPassword } from '../lib/password';
import { parseWith } from '../lib/validate';
import { UsersRepository } from '../repositories/users.repo';
import { AuditLogsRepository } from '../repositories/auditLogs.repo';
import { OtpsRepository } from '../repositories/otps.repo';
import {
  googleAuthSchema,
  sendOtpSchema,
  signInSchema,
  signOutSchema,
  signUpSchema,
  verifyOtpSchema,
} from '../schemas/auth.schema';
import { sendOtpEmail } from '../services/email';

// High-security route-level rate limiting to prevent brute force & credential stuffing
const authRateLimit = {
  max: 5,
  timeWindow: '1 minute',
  errorResponseBuilder: () => ({
    statusCode: 429,
    error: 'Too Many Requests',
    message: 'Too many authentication attempts. Please wait 1 minute before trying again to protect your account.',
    code: 'RATE_LIMIT_EXCEEDED',
  }),
};

const otpRateLimit = {
  max: 3,
  timeWindow: '1 minute',
  errorResponseBuilder: () => ({
    statusCode: 429,
    error: 'Too Many Requests',
    message: 'Too many OTP requests. Please wait 1 minute before requesting another code.',
    code: 'RATE_LIMIT_EXCEEDED',
  }),
};

function cookieOpts() {
  const isProd = appConfig.isProd();
  return {
    path: '/',
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
    domain: appConfig.cookieDomain || undefined,
    maxAge: 60 * 60 * 24 * 365, // 1 year persistent login
  };
}

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  // SIGNUP (Protected with 5 attempts / min)
  fastify.post('/auth/signup', { config: { rateLimit: authRateLimit } }, async (request, reply) => {
    const body = parseWith(signUpSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    const audit = AuditLogsRepository.fromDb(fastify.mongo);

    // Optional Cloudflare Turnstile Verification in production
    if (appConfig.isProd() && appConfig.turnstileSecret && body.turnstileToken) {
      try {
        const formData = new URLSearchParams();
        formData.append('secret', appConfig.turnstileSecret);
        formData.append('response', body.turnstileToken);
        formData.append('remoteip', request.ip);

        const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          body: formData,
        });
        const verifyJson = (await verifyRes.json()) as { success: boolean };
        if (!verifyJson.success) {
          throw new AppError(ErrorCode.BAD_REQUEST, 'CAPTCHA verification failed. Please try again.');
        }
      } catch (err) {
        if (err instanceof AppError) throw err;
        request.log.warn({ err }, 'Turnstile verification error');
      }
    }

    const existing = await users.findByEmail(body.email);
    if (existing) {
      throw new AppError(ErrorCode.CONFLICT, 'An account with this email already exists');
    }

    const now = new Date();
    const user = await users.create({
      email: body.email,
      passwordHash: await hashPassword(body.password),
      name: body.name,
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor: body.isMinor ?? false,
      guardianConsentAt: body.isMinor && body.guardianConsent ? now : undefined,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    });

    await audit.log({
      ownerId: user._id.toHexString(),
      action: 'signup',
      ipHash: hashIp(request.ip),
      userAgent: request.headers['user-agent'],
    });

    const token = await reply.jwtSign({
      ownerId: user._id.toHexString(),
      tokenVersion: user.tokenVersion,
    });
    reply.setCookie('session', token, cookieOpts());

    return {
      user: {
        id: user._id.toHexString(),
        email: user.email,
        displayName: user.name,
        preferredLanguage: user.preferredLanguage,
        plan: user.plan,
        isMinor: user.isMinor,
        guardianConsentAt: user.guardianConsentAt?.toISOString(),
        createdAt: user.createdAt.toISOString(),
      },
    };
  });

  // SIGNIN (Password - Protected with 5 attempts / min)
  fastify.post('/auth/signin', { config: { rateLimit: authRateLimit } }, async (request, reply) => {
    const body = parseWith(signInSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    const audit = AuditLogsRepository.fromDb(fastify.mongo);

    const user = await users.findByEmail(body.email);
    if (!user || !user.passwordHash || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid email or password');
    }

    await audit.log({
      ownerId: user._id.toHexString(),
      action: 'login',
      ipHash: hashIp(request.ip),
      userAgent: request.headers['user-agent'],
      metadata: { method: 'password' },
    });

    const token = await reply.jwtSign({
      ownerId: user._id.toHexString(),
      tokenVersion: user.tokenVersion,
    });
    reply.setCookie('session', token, cookieOpts());

    return {
      user: {
        id: user._id.toHexString(),
        email: user.email,
        displayName: user.name,
        preferredLanguage: user.preferredLanguage,
        plan: user.plan,
        isMinor: user.isMinor,
        guardianConsentAt: user.guardianConsentAt?.toISOString(),
        createdAt: user.createdAt.toISOString(),
      },
    };
  });

  // EMAIL OTP - SEND (Strict limit: 3 requests / min to prevent email flooding)
  fastify.post('/auth/otp/send', { config: { rateLimit: otpRateLimit } }, async (request) => {
    const body = parseWith(sendOtpSchema, request.body);
    const otps = OtpsRepository.fromDb(fastify.mongo);

    // Generate secure 6-digit numeric OTP
    const rawCode = crypto.randomInt(100000, 999999).toString();
    await otps.createOtp(body.email, rawCode);

    // Send OTP via configured email service (or dev console fallback)
    await sendOtpEmail({ to: body.email, code: rawCode });

    return {
      ok: true,
      message: 'OTP sent to your email address',
    };
  });

  // EMAIL OTP - VERIFY (Protected with 5 attempts / min)
  fastify.post('/auth/otp/verify', { config: { rateLimit: authRateLimit } }, async (request, reply) => {
    const body = parseWith(verifyOtpSchema, request.body);
    const otps = OtpsRepository.fromDb(fastify.mongo);
    const users = UsersRepository.fromDb(fastify.mongo);
    const audit = AuditLogsRepository.fromDb(fastify.mongo);

    await otps.verifyOtp(body.email, body.code);

    let user = await users.findByEmail(body.email);
    if (!user) {
      const now = new Date();
      user = await users.create({
        email: body.email,
        name: body.name || body.email.split('@')[0] || 'Student',
        preferredLanguage: 'hinglish',
        plan: 'free',
        isMinor: false,
        tokenVersion: 1,
        createdAt: now,
        updatedAt: now,
      });
      await audit.log({
        ownerId: user._id.toHexString(),
        action: 'signup',
        ipHash: hashIp(request.ip),
        userAgent: request.headers['user-agent'],
        metadata: { method: 'email_otp' },
      });
    } else {
      await audit.log({
        ownerId: user._id.toHexString(),
        action: 'login',
        ipHash: hashIp(request.ip),
        userAgent: request.headers['user-agent'],
        metadata: { method: 'email_otp' },
      });
    }

    const token = await reply.jwtSign({
      ownerId: user._id.toHexString(),
      tokenVersion: user.tokenVersion,
    });
    reply.setCookie('session', token, cookieOpts());

    return {
      user: {
        id: user._id.toHexString(),
        email: user.email,
        displayName: user.name,
        preferredLanguage: user.preferredLanguage,
        plan: user.plan,
        isMinor: user.isMinor,
        guardianConsentAt: user.guardianConsentAt?.toISOString(),
        createdAt: user.createdAt.toISOString(),
      },
    };
  });

  // GOOGLE LOGIN (Client-side Token Exchange - 15 attempts / min)
  fastify.post('/auth/google', { config: { rateLimit: { max: 15, timeWindow: '1 minute' } } }, async (request, reply) => {
    const body = parseWith(googleAuthSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    const audit = AuditLogsRepository.fromDb(fastify.mongo);

    let googleEmail = '';
    let googleName = '';
    let googleSub = '';

    // Verify Google ID token signature via Google's tokeninfo endpoint
    try {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.idToken)}`,
      );

      if (verifyRes.ok) {
        const payload = (await verifyRes.json()) as {
          email?: string;
          name?: string;
          sub?: string;
          aud?: string;
          iss?: string;
        };

        // Verify the token was issued for our client ID
        if (payload.aud && appConfig.googleClientId && payload.aud !== appConfig.googleClientId) {
          throw new AppError(ErrorCode.UNAUTHORIZED, 'Google token issued for a different client');
        }

        // Verify issuer
        if (payload.iss && !['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)) {
          throw new AppError(ErrorCode.UNAUTHORIZED, 'Google token has invalid issuer');
        }

        googleEmail = payload.email || '';
        googleName = payload.name || '';
        googleSub = payload.sub || '';
      } else {
        // Fallback for mocked tokens in development/test
        if (appConfig.nodeEnv !== 'production' && body.idToken.includes('.')) {
          try {
            const parts = body.idToken.split('.');
            if (parts.length === 3) {
              const decoded = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
              if (decoded.email) {
                googleEmail = decoded.email;
                googleName = decoded.name || '';
                googleSub = decoded.sub || `google_${Date.now()}`;
              }
            }
          } catch {}
        }
        if (!googleEmail) {
          throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid Google ID token');
        }
      }
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid Google ID token');
    }

    if (!googleEmail) {
      throw new AppError(ErrorCode.UNAUTHORIZED, 'Google token did not contain an email address');
    }

    const user = await users.upsertGoogleUser(googleSub, googleEmail, googleName || googleEmail.split('@')[0]);

    await audit.log({
      ownerId: user._id.toHexString(),
      action: 'login',
      ipHash: hashIp(request.ip),
      userAgent: request.headers['user-agent'],
      metadata: { method: 'google' },
    });

    const token = await reply.jwtSign({
      ownerId: user._id.toHexString(),
      tokenVersion: user.tokenVersion,
    });
    reply.setCookie('session', token, cookieOpts());

    return {
      user: {
        id: user._id.toHexString(),
        email: user.email,
        displayName: user.name,
        preferredLanguage: user.preferredLanguage,
        plan: user.plan,
        isMinor: user.isMinor,
        guardianConsentAt: user.guardianConsentAt?.toISOString(),
        createdAt: user.createdAt.toISOString(),
      },
    };
  });

  // GOOGLE OAUTH - DIRECT REDIRECT
  fastify.get('/auth/google', async (request, reply) => {
    const { origin } = request.query as { origin?: string };
    const clientOrigin = origin && (origin.startsWith('http://') || origin.startsWith('https://'))
      ? origin.replace(/\/$/, '')
      : appConfig.appOrigin;

    if (!appConfig.googleClientId) {
      return reply.redirect(`${clientOrigin}/signin?error=google_not_configured`);
    }
    const redirectUri = `${appConfig.apiOrigin}/v1/auth/google/callback`;
    const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    googleUrl.searchParams.set('client_id', appConfig.googleClientId);
    googleUrl.searchParams.set('redirect_uri', redirectUri);
    googleUrl.searchParams.set('response_type', 'code');
    googleUrl.searchParams.set('scope', 'openid email profile');
    googleUrl.searchParams.set('prompt', 'select_account');
    if (clientOrigin) {
      googleUrl.searchParams.set('state', Buffer.from(clientOrigin).toString('base64url'));
    }
    return reply.redirect(googleUrl.toString());
  });

  // GOOGLE OAUTH - CALLBACK
  fastify.get('/auth/google/callback', async (request, reply) => {
    const { code, error, state } = request.query as { code?: string; error?: string; state?: string };
    let returnOrigin = appConfig.appOrigin;
    if (state) {
      try {
        let decoded = state;
        if (!decoded.startsWith('http://') && !decoded.startsWith('https://')) {
          decoded = Buffer.from(state, 'base64url').toString('utf8');
        }
        if (decoded.startsWith('http://') || decoded.startsWith('https://')) {
          returnOrigin = decoded.replace(/\/$/, '');
        }
      } catch {}
    }

    if (error || !code) {
      return reply.redirect(`${returnOrigin}/signin?error=${encodeURIComponent(error || 'missing_google_code')}`);
    }

    const proto = (request.headers['x-forwarded-proto'] as string)?.split(',')[0].trim() || (request.protocol ?? 'https');
    const host = (request.headers['x-forwarded-host'] as string)?.split(',')[0].trim() || request.headers.host;
    const detectedOrigin = host ? `${proto}://${host}` : appConfig.apiOrigin;
    const redirectUri = `${detectedOrigin}/v1/auth/google/callback`;

    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: appConfig.googleClientId,
          client_secret: appConfig.googleClientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        fastify.log.error({ errText, redirectUri, clientId: appConfig.googleClientId }, 'Google OAuth token exchange failed');
        let reason = '';
        try {
          const parsed = JSON.parse(errText);
          reason = parsed.error || '';
        } catch {}
        const errorParam = reason ? `google_token_exchange_failed&reason=${encodeURIComponent(reason)}` : 'google_token_exchange_failed';
        return reply.redirect(`${returnOrigin}/signin?error=${errorParam}`);
      }

      const tokens = (await tokenRes.json()) as { access_token?: string; id_token?: string };
      const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });

      if (!userInfoRes.ok) {
        return reply.redirect(`${returnOrigin}/signin?error=google_userinfo_failed`);
      }

      const userInfo = (await userInfoRes.json()) as { sub?: string; email?: string; name?: string };
      if (!userInfo.email) {
        return reply.redirect(`${returnOrigin}/signin?error=google_no_email`);
      }

      const users = UsersRepository.fromDb(fastify.mongo);
      const audit = AuditLogsRepository.fromDb(fastify.mongo);

      const user = await users.upsertGoogleUser(
        userInfo.sub || `google_${Date.now()}`,
        userInfo.email,
        userInfo.name || userInfo.email.split('@')[0],
      );

      await audit.log({
        ownerId: user._id.toHexString(),
        action: 'login',
        ipHash: hashIp(request.ip),
        userAgent: request.headers['user-agent'],
        metadata: { method: 'google_oauth' },
      });

      const sessionToken = await reply.jwtSign({
        ownerId: user._id.toHexString(),
        tokenVersion: user.tokenVersion,
      });
      reply.setCookie('session', sessionToken, cookieOpts());
      return reply.redirect(`${returnOrigin}/app?token=${encodeURIComponent(sessionToken)}`);
    } catch (err: any) {
      fastify.log.error(err, 'Google OAuth callback exception');
      return reply.redirect(`${returnOrigin}/signin?error=google_callback_error`);
    }
  });

  // GITHUB OAUTH - REDIRECT
  fastify.get('/auth/github', async (request, reply) => {
    const { origin } = request.query as { origin?: string };
    const clientOrigin = origin && (origin.startsWith('http://') || origin.startsWith('https://'))
      ? origin.replace(/\/$/, '')
      : appConfig.appOrigin;

    if (!appConfig.githubClientId) {
      return reply.redirect(`${clientOrigin}/signin?error=github_not_configured`);
    }
    const redirectUri = `${appConfig.apiOrigin}/v1/auth/github/callback`;
    const githubUrl = new URL('https://github.com/login/oauth/authorize');
    githubUrl.searchParams.set('client_id', appConfig.githubClientId);
    githubUrl.searchParams.set('redirect_uri', redirectUri);
    githubUrl.searchParams.set('scope', 'read:user user:email');
    if (clientOrigin) {
      githubUrl.searchParams.set('state', Buffer.from(clientOrigin).toString('base64url'));
    }
    return reply.redirect(githubUrl.toString());
  });

  // GITHUB OAUTH - CALLBACK
  fastify.get('/auth/github/callback', async (request, reply) => {
    const { code, error, state } = request.query as { code?: string; error?: string; state?: string };
    let returnOrigin = appConfig.appOrigin;
    if (state) {
      try {
        let decoded = state;
        if (!decoded.startsWith('http://') && !decoded.startsWith('https://')) {
          decoded = Buffer.from(state, 'base64url').toString('utf8');
        }
        if (decoded.startsWith('http://') || decoded.startsWith('https://')) {
          returnOrigin = decoded.replace(/\/$/, '');
        }
      } catch {}
    }

    if (error || !code) {
      return reply.redirect(`${returnOrigin}/signin?error=${encodeURIComponent(error || 'missing_github_code')}`);
    }

    const proto = (request.headers['x-forwarded-proto'] as string)?.split(',')[0].trim() || (request.protocol ?? 'https');
    const host = (request.headers['x-forwarded-host'] as string)?.split(',')[0].trim() || request.headers.host;
    const detectedOrigin = host ? `${proto}://${host}` : appConfig.apiOrigin;
    const redirectUri = `${detectedOrigin}/v1/auth/github/callback`;

    try {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          client_id: appConfig.githubClientId,
          client_secret: appConfig.githubClientSecret,
          code,
          redirect_uri: redirectUri,
        }),
      });

      const tokenData = (await tokenRes.json()) as { access_token?: string; error?: string };
      if (!tokenRes.ok || !tokenData.access_token) {
        fastify.log.error({ tokenData }, 'GitHub token exchange failed');
        return reply.redirect(`${returnOrigin}/signin?error=github_token_exchange_failed`);
      }

      // Fetch profile from GitHub
      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'User-Agent': 'SelfLibrary-App',
        },
      });
      const ghUser = (await userRes.json()) as { id?: number; name?: string; login?: string; email?: string };

      let email = ghUser.email;
      if (!email) {
        // User's primary email might be private, fetch from /user/emails
        const emailsRes = await fetch('https://api.github.com/user/emails', {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            'User-Agent': 'SelfLibrary-App',
          },
        });
        if (emailsRes.ok) {
          const emails = (await emailsRes.json()) as Array<{ email: string; primary: boolean; verified: boolean }>;
          const primary = emails.find((e) => e.primary && e.verified) || emails[0];
          if (primary) email = primary.email;
        }
      }

      if (!email) {
        email = `${ghUser.login || ghUser.id}@users.noreply.github.com`;
      }

      const users = UsersRepository.fromDb(fastify.mongo);
      const audit = AuditLogsRepository.fromDb(fastify.mongo);

      const user = await users.upsertGithubUser(
        String(ghUser.id),
        email,
        ghUser.name || ghUser.login || email.split('@')[0],
      );

      await audit.log({
        ownerId: user._id.toHexString(),
        action: 'login',
        ipHash: hashIp(request.ip),
        userAgent: request.headers['user-agent'],
        metadata: { method: 'github_oauth' },
      });

      const sessionToken = await reply.jwtSign({
        ownerId: user._id.toHexString(),
        tokenVersion: user.tokenVersion,
      });
      reply.setCookie('session', sessionToken, cookieOpts());
      return reply.redirect(`${returnOrigin}/app?token=${encodeURIComponent(sessionToken)}`);
    } catch (err: any) {
      fastify.log.error(err, 'GitHub OAuth callback error');
      return reply.redirect(`${returnOrigin}/signin?error=github_callback_error`);
    }
  });

  // SIGNOUT (current device)
  fastify.post('/auth/signout', async (request, reply) => {
    parseWith(signOutSchema, request.body ?? {});
    reply.clearCookie('session', cookieOpts());
    return { ok: true };
  });

  // SIGNOUT ALL (logout everywhere)
  fastify.post('/auth/signout-all', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const users = UsersRepository.fromDb(fastify.mongo);
    const audit = AuditLogsRepository.fromDb(fastify.mongo);

    await users.revokeAllSessions(request.user!.ownerId);
    await audit.log({
      ownerId: request.user!.ownerId,
      action: 'logout_all',
      ipHash: hashIp(request.ip),
      userAgent: request.headers['user-agent'],
    });

    reply.clearCookie('session', cookieOpts());
    return { ok: true, message: 'Signed out of all devices' };
  });
};
