import { FastifyPluginAsync } from 'fastify';
import { adminRoutes } from './admin';
import { authRoutes } from './auth';
import { chatRoutes } from './chat';
import { documentRoutes } from './documents';
import { healthRoutes } from './health';
import { libraryRoutes } from './libraries';
import { meRoutes } from './me';
import { notesRoutes } from './notes';
import { paymentRoutes } from './payments';
import { testRoutes } from './tests';
import { uploadRoutes } from './uploads';

export const registerV1Routes: FastifyPluginAsync = async (fastify) => {
  await fastify.register(healthRoutes);
  await fastify.register(authRoutes);
  await fastify.register(meRoutes);
  await fastify.register(adminRoutes);
  await fastify.register(paymentRoutes);
  await fastify.register(libraryRoutes);
  await fastify.register(uploadRoutes);
  await fastify.register(documentRoutes);
  await fastify.register(chatRoutes);
  await fastify.register(testRoutes);
  await fastify.register(notesRoutes);
};
