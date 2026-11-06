import { FastifyPluginAsync } from 'fastify';
import { AppError, ErrorCode } from '../lib/errors';
import { getPlanLimits } from '../lib/plans';
import { parseWith } from '../lib/validate';
import { UsersRepository } from '../repositories/users.repo';
import { JobsRepository } from '../repositories/jobs.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { ChunksRepository } from '../repositories/chunks.repo';
import { deleteLibraryFully } from '../services/deletion';
import {
  createLibrarySchema,
  libraryParamsSchema,
  listLibrariesQuerySchema,
  updateLibrarySchema,
} from '../schemas/libraries.schema';

function serialize(lib: any) {
  return {
    _id: lib._id.toHexString(),
    id: lib._id.toHexString(),
    ownerId: lib.ownerId,
    name: lib.name,
    description: lib.description || '',
    documentCount: lib.documentCount,
    totalSizeBytes: lib.totalSizeBytes,
    createdAt: lib.createdAt.toISOString(),
    updatedAt: lib.updatedAt.toISOString(),
  };
}

export const libraryRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', fastify.authenticate);

  fastify.get('/libraries', async (request) => {
    const query = parseWith(listLibrariesQuerySchema, request.query);
    const repos = LibrariesRepository.fromDb(fastify.mongo, request.user!.ownerId);
    const items = await repos.list(query.page, query.limit);
    return { items: items.map(serialize) };
  });

  fastify.get('/libraries/:id', async (request) => {
    const params = parseWith(libraryParamsSchema, request.params);
    const repos = LibrariesRepository.fromDb(fastify.mongo, request.user!.ownerId);
    const existing = await repos.findById(params.id);
    if (!existing) throw new AppError(ErrorCode.NOT_FOUND, 'Library not found');
    return serialize(existing);
  });

  fastify.post('/libraries', async (request) => {
    const body = parseWith(createLibrarySchema, request.body);
    const ownerId = request.user!.ownerId;
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(ownerId);
    const limits = getPlanLimits(user?.plan ?? 'free');
    const repos = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const count = await repos.count();
    if (count >= limits.maxLibraries) {
      throw new AppError(ErrorCode.LIBRARY_LIMIT_REACHED, 'Library limit reached for this plan');
    }
    const now = new Date();
    const lib = await repos.insert({
      ownerId,
      name: body.name,
      description: body.description,
      documentCount: 0,
      totalSizeBytes: 0,
      createdAt: now,
      updatedAt: now,
    });
    return serialize(lib);
  });

  fastify.patch('/libraries/:id', async (request) => {
    const params = parseWith(libraryParamsSchema, request.params);
    const body = parseWith(updateLibrarySchema, request.body);
    const repos = LibrariesRepository.fromDb(fastify.mongo, request.user!.ownerId);
    const existing = await repos.findById(params.id);
    if (!existing) throw new AppError(ErrorCode.NOT_FOUND, 'Library not found');
    await repos.updateFields(existing._id, body);
    const updated = await repos.findById(params.id);
    return serialize(updated);
  });

  fastify.delete('/libraries/:id', async (request, reply) => {
    const params = parseWith(libraryParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    const repos = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const existing = await repos.findById(params.id);
    if (!existing) throw new AppError(ErrorCode.NOT_FOUND, 'Library not found');

    await deleteLibraryFully({
      libraryId: params.id,
      documents: DocumentsRepository.fromDb(fastify.mongo, ownerId),
      chunks: ChunksRepository.fromDb(fastify.mongo, ownerId),
      jobs: JobsRepository.fromDb(fastify.mongo),
      libraries: repos,
      storage: fastify.storage,
    });
    return reply.status(204).send();
  });
};
