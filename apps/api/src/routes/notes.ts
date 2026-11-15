// src/routes/notes.ts
import { FastifyPluginAsync } from 'fastify';
import { ObjectId } from 'mongodb';
import { AppError, ErrorCode } from '../lib/errors';
import { parseWith } from '../lib/validate';
import { getLlmProvider } from '../providers/llm';
import { getStorageProvider } from '../providers/storage';
import { ChunksRepository } from '../repositories/chunks.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { GeneratedNotesRepository } from '../repositories/generatedNotes.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { UsageEventsRepository } from '../repositories/usageEvents.repo';
import {
  generateNotesSchema,
  listNotesQuerySchema,
  notesExportQuerySchema,
  notesParamsSchema,
  updateNotesSchema,
} from '../schemas/notes.schema';
import { exportNote, generateNotes } from '../services/notes';

function serializeNote(note: any) {
  return {
    _id: note._id.toHexString(),
    id: note._id.toHexString(),
    ownerId: note.ownerId,
    libraryId: note.libraryId.toHexString(),
    kind: note.kind,
    language: note.language,
    title: note.title,
    contentMd: note.contentMd,
    exportKey: note.exportKey,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

export const notesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', fastify.authenticate);

  fastify.get('/notes', async (request) => {
    const query = parseWith(listNotesQuerySchema, request.query);
    const ownerId = request.user!.ownerId;
    const notesRepo = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);

    const items = query.libraryId
      ? await notesRepo.listByLibrary(new ObjectId(query.libraryId), query.page, query.limit)
      : await notesRepo.listAll(query.page, query.limit);

    return { items: items.map(serializeNote) };
  });

  fastify.post('/notes', async (request) => {
    const body = parseWith(generateNotesSchema, request.body);
    const ownerId = request.user!.ownerId;

    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const chunks = ChunksRepository.fromDb(fastify.mongo, ownerId);
    const generatedNotes = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);
    const usageEvents = UsageEventsRepository.fromDb(fastify.mongo, ownerId);
    const storage = getStorageProvider();
    const llm = getLlmProvider();

    const note = await generateNotes(
      {
        ownerId,
        libraryId: new ObjectId(body.libraryId),
        documentIds: body.documentIds?.map((id) => new ObjectId(id)),
        kind: body.kind as any,
        language: body.language,
        title: body.title,
        topicFocus: body.topicFocus,
      },
      {
        libraries,
        documents,
        chunks,
        generatedNotes,
        usageEvents,
        storage,
        llm,
      },
    );

    return serializeNote(note);
  });

  fastify.get('/notes/:id', async (request) => {
    const params = parseWith(notesParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    const notesRepo = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);

    const note = await notesRepo.findById(params.id);
    if (!note) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Notes not found');
    }

    return serializeNote(note);
  });

  fastify.patch('/notes/:id', async (request) => {
    const params = parseWith(notesParamsSchema, request.params);
    const body = parseWith(updateNotesSchema, request.body);
    const ownerId = request.user!.ownerId;
    const notesRepo = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);

    const updated = await notesRepo.updateContent(new ObjectId(params.id), body.contentMd, body.title);
    if (!updated) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Notes not found');
    }

    return serializeNote(updated);
  });

  fastify.delete('/notes/:id', async (request) => {
    const params = parseWith(notesParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    const notesRepo = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);

    const ok = await notesRepo.deleteById(params.id);
    if (!ok) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Notes not found');
    }

    return { success: true };
  });

  fastify.get('/notes/:id/export', async (request) => {
    const params = parseWith(notesParamsSchema, request.params);
    const query = parseWith(notesExportQuerySchema, request.query);
    const ownerId = request.user!.ownerId;

    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const chunks = ChunksRepository.fromDb(fastify.mongo, ownerId);
    const generatedNotes = GeneratedNotesRepository.fromDb(fastify.mongo, ownerId);
    const usageEvents = UsageEventsRepository.fromDb(fastify.mongo, ownerId);
    const storage = getStorageProvider();
    const llm = getLlmProvider();

    const res = await exportNote(new ObjectId(params.id), query.format ?? 'pdf', ownerId, {
      libraries,
      documents,
      chunks,
      generatedNotes,
      usageEvents,
      storage,
      llm,
    });

    return res;
  });
};
