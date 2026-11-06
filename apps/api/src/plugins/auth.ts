import { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { AppError, ErrorCode } from '../lib/errors';
import { RequestUser } from '../types';
import { UsersRepository } from '../repositories/users.repo';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

const authPluginFn: FastifyPluginAsync = async (fastify) => {
  fastify.decorate('authenticate', async function (request: FastifyRequest) {
    try {
      await request.jwtVerify();
      const payload = request.user as unknown as { ownerId?: string; tokenVersion?: number };
      if (!payload?.ownerId) {
        throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid token payload');
      }

      // Check token version if user repo is available
      if (fastify.mongo) {
        const users = UsersRepository.fromDb(fastify.mongo);
        const user = await users.findById(payload.ownerId);
        if (!user) {
          throw new AppError(ErrorCode.SESSION_EXPIRED, 'User account no longer exists');
        }
        if (payload.tokenVersion !== undefined && user.tokenVersion !== undefined && payload.tokenVersion < user.tokenVersion) {
          throw new AppError(ErrorCode.SESSION_EXPIRED, 'Session has been invalidated. Please log in again.');
        }
      }

      const user: RequestUser = {
        ownerId: String(payload.ownerId),
        tokenVersion: payload.tokenVersion,
      };
      request.user = user;
    } catch (err) {
      if (err instanceof AppError) throw err;
      const code = (err as { code?: string }).code || '';
      if (code === 'FST_JWT_AUTHORIZATION_TOKEN_EXPIRED' || code === 'FAST_JWT_EXPIRED') {
        throw new AppError(ErrorCode.SESSION_EXPIRED, 'Session expired');
      }
      throw new AppError(ErrorCode.UNAUTHORIZED, 'Authentication required');
    }
  });
};

export const authPlugin = fp(authPluginFn, { name: 'authPlugin' });
