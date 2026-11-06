import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import { ZodError } from 'zod';
import { AppError, ErrorCode } from '../lib/errors';
import { generateRequestId } from '../lib/ids';
import { zodToAppError } from '../lib/validate';

const errorHandlerFn: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', async (request) => {
    (request as any).requestId = (request.headers['x-request-id'] as string) || generateRequestId();
  });

  fastify.setErrorHandler((err, request, reply) => {
    const requestId = (request as any).requestId || generateRequestId();

    if (err instanceof ZodError) {
      const appErr = zodToAppError(err);
      return reply.status(appErr.statusCode).send({
        error: { code: appErr.code, message: appErr.message, requestId },
      });
    }

    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        error: { code: err.code, message: err.message, requestId },
      });
    }

    const status = (err as any).statusCode || 500;
    if (status === 401) {
      return reply.status(401).send({
        error: { code: ErrorCode.UNAUTHORIZED, message: 'Authentication required', requestId },
      });
    }
    if (status === 429) {
      return reply.status(429).send({
        error: { code: ErrorCode.RATE_LIMITED, message: 'Too many requests', requestId },
      });
    }

    request.log.error({ err, requestId }, 'Unhandled error');
    return reply.status(500).send({
      error: { code: ErrorCode.INTERNAL, message: 'Internal server error', requestId },
    });
  });
};

export const errorHandler = fp(errorHandlerFn, { name: 'errorHandler' });
