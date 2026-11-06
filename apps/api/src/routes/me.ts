// src/routes/me.ts
import { FastifyPluginAsync } from 'fastify';
import { ObjectId } from 'mongodb';
import { AppError, ErrorCode } from '../lib/errors';
import { parseWith } from '../lib/validate';
import { getStorageProvider } from '../providers/storage';
import { ChunksRepository } from '../repositories/chunks.repo';
import { ConversationsRepository } from '../repositories/conversations.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { GeneratedNotesRepository } from '../repositories/generatedNotes.repo';
import { JobsRepository } from '../repositories/jobs.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { MessagesRepository } from '../repositories/messages.repo';
import { TestAttemptsRepository } from '../repositories/testAttempts.repo';
import { TestsRepository } from '../repositories/tests.repo';
import { UsersRepository } from '../repositories/users.repo';
import { meQuerySchema, updateProfileSchema } from '../schemas/me.schema';
import { deleteAccountFully } from '../services/deletion';

export const meRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/me', { preHandler: [fastify.authenticate] }, async (request) => {
    parseWith(meQuerySchema, request.query);
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(request.user!.ownerId);
    if (!user) throw new AppError(ErrorCode.UNAUTHORIZED, 'Session expired');
    return {
      _id: user._id.toHexString(),
      id: user._id.toHexString(),
      email: user.email,
      name: user.name,
      displayName: user.name,
      preferredLanguage: user.preferredLanguage,
      plan: user.plan,
      isMinor: user.isMinor,
      createdAt: user.createdAt.toISOString(),
    };
  });

  fastify.patch('/me', { preHandler: [fastify.authenticate] }, async (request) => {
    const body = parseWith(updateProfileSchema, request.body);
    const users = UsersRepository.fromDb(fastify.mongo);
    await users.updateProfile(request.user!.ownerId, {
      name: body.name,
      preferredLanguage: body.preferredLanguage,
    });
    const user = await users.findById(request.user!.ownerId);
    if (!user) throw new AppError(ErrorCode.NOT_FOUND, 'User not found');
    return {
      _id: user._id.toHexString(),
      email: user.email,
      name: user.name,
      preferredLanguage: user.preferredLanguage,
      plan: user.plan,
      isMinor: user.isMinor,
      createdAt: user.createdAt.toISOString(),
    };
  });

  fastify.delete('/me', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const ownerId = request.user!.ownerId;

    const users = UsersRepository.fromDb(fastify.mongo);
    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const chunks = ChunksRepository.fromDb(fastify.mongo, ownerId);
    const jobs = JobsRepository.fromDb(fastify.mongo);
    const conversations = ConversationsRepository.fromDb(fastify.mongo, ownerId);
    const messages = MessagesRepository.fromDb(fastify.mongo, ownerId);
    const tests = TestsRepository.fromDb(fastify.mongo, ownerId);
    const testAttempts = TestAttemptsRepository.fromDb(fastify.mongo, ownerId);
    const generatedNotes = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);
    const storage = getStorageProvider();

    await deleteAccountFully({
      ownerId,
      users,
      libraries,
      documents,
      chunks,
      jobs,
      conversations,
      messages,
      tests,
      testAttempts,
      generatedNotes,
      storage,
    });

    reply.clearCookie('session', {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    return { message: 'Account and all associated data permanently deleted' };
  });

  fastify.get('/me/export', { preHandler: [fastify.authenticate] }, async (request) => {
    const ownerId = request.user!.ownerId;

    const users = UsersRepository.fromDb(fastify.mongo);
    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const conversations = ConversationsRepository.fromDb(fastify.mongo, ownerId);
    const tests = TestsRepository.fromDb(fastify.mongo, ownerId);
    const generatedNotes = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);
    const storage = getStorageProvider();

    const user = await users.findById(ownerId);
    if (!user) {
      throw new AppError(ErrorCode.NOT_FOUND, 'User not found');
    }

    const libs = await libraries.list(1, 500);
    const docs = await documents.listByLibrary(undefined, 1, 500);
    const convs = await conversations.list(1, 500);
    const testsList = await tests.findMany({}, 0, 500);
    const notesList = await generatedNotes.listByLibrary(new ObjectId(), 1, 500).catch(() => []);

    const exportData = {
      exportDate: new Date().toISOString(),
      user: {
        id: user._id.toHexString(),
        email: user.email,
        name: user.name,
        preferredLanguage: user.preferredLanguage,
        plan: user.plan,
        createdAt: user.createdAt.toISOString(),
      },
      libraries: libs.map((l) => ({ id: l._id.toHexString(), name: l.name, description: l.description })),
      documents: docs.map((d) => ({ id: d._id.toHexString(), filename: d.filename, sizeBytes: d.sizeBytes })),
      conversations: convs.map((c) => ({ id: c._id.toHexString(), title: c.title })),
      tests: testsList.map((t) => ({ id: t._id.toHexString(), title: t.title, questionCount: t.questions.length })),
      notes: notesList.map((n) => ({ id: n._id.toHexString(), title: n.title, kind: n.kind })),
    };

    const payloadBuffer = Buffer.from(JSON.stringify(exportData, null, 2), 'utf8');
    const exportKey = `exports/${ownerId}/data-export-${Date.now()}.json`;
    const filename = `self-library-export-${new Date().toISOString().split('T')[0]}.json`;

    await storage.putObject(exportKey, payloadBuffer, 'application/json');
    const downloadUrl = await storage.getSignedDownloadUrl(exportKey, filename);

    return { downloadUrl, filename, sizeBytes: payloadBuffer.length };
  });
};
