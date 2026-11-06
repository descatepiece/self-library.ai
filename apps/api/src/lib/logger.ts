// src/lib/logger.ts
import pino from 'pino';
import { appConfig } from './config';

const isTest = process.env['NODE_ENV'] === 'test';

export const logger = pino({
  level: isTest ? 'silent' : appConfig.isProd() ? 'info' : 'debug',
  transport: appConfig.isProd() || isTest
    ? undefined
    : { target: 'pino-pretty', options: { colorize: true } },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
    ],
    censor: '[REDACTED]',
  },
  serializers: {
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
    err: pino.stdSerializers.err,
  },
});

export type Logger = pino.Logger;

export function createLogger(name: string): Logger {
  return logger.child({ module: name });
}
