import { FastifyPluginAsync } from 'fastify';
import { parseWith } from '../lib/validate';
import { healthQuerySchema, healthResponseSchema, readyResponseSchema } from '../schemas/health.schema';

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async () => {
    return { ok: true, name: 'Self Library API', status: 'live' };
  });

  fastify.get('/healthz', async (request) => {
    parseWith(healthQuerySchema, request.query);
    return healthResponseSchema.parse({ ok: true });
  });

  fastify.get('/readyz', async (request, reply) => {
    parseWith(healthQuerySchema, request.query);
    try {
      await fastify.mongo.command({ ping: 1 });
      return readyResponseSchema.parse({ ok: true });
    } catch {
      return reply.status(503).send(readyResponseSchema.parse({ ok: false }));
    }
  });
};
