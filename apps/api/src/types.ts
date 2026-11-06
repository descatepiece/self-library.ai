// src/types.ts
import '@fastify/jwt';

export interface RequestUser {
  ownerId: string;
  tokenVersion?: number;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { ownerId: string; tokenVersion?: number };
    user: RequestUser;
  }
}
