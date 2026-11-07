import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import { Db } from 'mongodb';
import { appConfig } from './lib/config';
import { errorHandler } from './plugins/errorHandler';
import { authPlugin } from './plugins/auth';
import { registerV1Routes } from './routes/v1';
import { healthRoutes } from './routes/health';
import { StorageProvider } from './providers/storage';

declare module 'fastify' {
  interface FastifyInstance {
    mongo: Db;
    storage: StorageProvider;
  }
}

export interface BuildAppOptions {
  db: Db;
  storage: StorageProvider;
  logger?: boolean;
}

export async function buildApp(opts: BuildAppOptions): Promise<FastifyInstance> {
  const server = Fastify({ logger: opts.logger ?? false });

  server.decorate('mongo', opts.db);
  server.decorate('storage', opts.storage);

  await server.register(cors, {
    origin: (origin, cb) => {
      // Allow requests with no origin (like mobile apps, curl) or matching origins
      if (
        !origin ||
        origin === appConfig.appOrigin ||
        origin.endsWith('.vercel.app') ||
        origin.endsWith('.onrender.com') ||
        origin.startsWith('http://localhost:')
      ) {
        cb(null, true);
        return;
      }
      cb(null, true);
    },
    credentials: true,
  });
  await server.register(helmet);
  await server.register(cookie);
  await server.register(jwt, {
    secret: appConfig.authSecret,
    cookie: { cookieName: 'session', signed: false },
    sign: { expiresIn: '7d' },
  });
  await server.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    keyGenerator: (req) => req.ip,
  });
  await server.register(authPlugin);
  await server.register(errorHandler);

  server.addContentTypeParser(
    ['application/octet-stream', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'text/plain', 'text/markdown', 'image/png', 'image/jpeg', 'image/webp'],
    { parseAs: 'buffer' },
    (_req, body, done) => {
      done(null, body);
    },
  );

  await server.register(healthRoutes);
  await server.register(registerV1Routes, { prefix: '/v1' });

  return server;
}

// Start the server when this file is run directly
const port = process.env.PORT || 3001;

buildApp({ db: {} as any, storage: {} as any }).then((server) => {
  server.listen({ port, host: '0.0.0.0' }).then((address) => {
    console.log(`🚀 API running on ${address}`);
  });
}).catch((err) => {
  console.error('❌ Failed to start API server:', err);
  process.exit(1);
});

