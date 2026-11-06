import path from 'path';
import { FastifyPluginAsync } from 'fastify';
import { ObjectId } from 'mongodb';
import { appConfig } from '../lib/config';
import { AppError, ErrorCode } from '../lib/errors';
import { generateStorageKey } from '../lib/ids';
import { getPlanLimits } from '../lib/plans';
import { parseWith } from '../lib/validate';
import { UsersRepository } from '../repositories/users.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { JobsRepository } from '../repositories/jobs.repo';
import {
  completeUploadParamsSchema,
  completeUploadSchema,
  initiateUploadSchema,
  uploadBlobParamsSchema,
} from '../schemas/uploads.schema';
import { documentParamsSchema } from '../schemas/documents.schema';

function extFromFilename(filename: string): string {
  return path.extname(filename).replace(/^\./, '').toLowerCase();
}

function serializeDoc(doc: any) {
  return {
    _id: doc._id.toHexString(),
    id: doc._id.toHexString(),
    libraryId: doc.libraryId.toHexString(),
    ownerId: doc.ownerId,
    filename: doc.filename,
    mimeType: doc.mime,
    mime: doc.mime,
    sizeBytes: doc.sizeBytes,
    storageKey: doc.storageKey,
    sha256: doc.sha256,
    status: doc.status,
    errorCode: doc.errorCode,
    pageCount: doc.pageCount,
    detectedLanguage: doc.detectedLanguage,
    progress: doc.progress ?? 0,
    extractedSnippet: doc.extractedSnippet,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export const uploadRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', fastify.authenticate);

  fastify.post('/uploads', async (request) => {
    const body = parseWith(initiateUploadSchema, request.body);
    const ownerId = request.user!.ownerId;
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(ownerId);
    const limits = getPlanLimits(user?.plan ?? 'free');
    const maxBytes = limits.maxFileMb * 1024 * 1024;
    if (body.sizeBytes > maxBytes) {
      throw new AppError(ErrorCode.FILE_TOO_LARGE, `File exceeds ${limits.maxFileMb} MB`);
    }

    const libraries = LibrariesRepository.fromDb(fastify.mongo, ownerId);
    const library = await libraries.findById(body.libraryId);
    if (!library) throw new AppError(ErrorCode.NOT_FOUND, 'Library not found');
    if (library.documentCount >= limits.maxFilesPerLibrary) {
      throw new AppError(ErrorCode.FILE_LIMIT_REACHED, 'File limit reached for this library');
    }

    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const dup = await documents.findByFilename(library._id, body.filename);
    if (dup) throw new AppError(ErrorCode.DUPLICATE_FILE, 'A file with this name already exists');

    const storageKey = generateStorageKey(extFromFilename(body.filename));
    const now = new Date();
    const doc = await documents.insert({
      ownerId,
      libraryId: library._id,
      filename: body.filename,
      mime: body.mime,
      sizeBytes: body.sizeBytes,
      storageKey,
      sha256: body.sha256.toLowerCase(),
      status: 'uploaded',
      progress: 0,
      createdAt: now,
      updatedAt: now,
    });
    await libraries.incrementCounts(library._id, 1, body.sizeBytes);

    const uploadUrl = await fastify.storage.getSignedUploadUrl(storageKey, body.mime, body.sizeBytes);
    return {
      document: serializeDoc(doc),
      documentId: doc._id.toHexString(),
      storageKey,
      uploadUrl,
    };
  });

  fastify.put('/uploads/blob/:key', async (request, reply) => {
    const rawKey = (request.params as { key: string }).key;
    const key = decodeURIComponent(rawKey);
    parseWith(uploadBlobParamsSchema, { key });
    const documents = DocumentsRepository.fromDb(fastify.mongo, request.user!.ownerId);
    const doc = await documents.findByStorageKey(key);
    if (!doc) throw new AppError(ErrorCode.NOT_FOUND, 'Upload not found');
    const body = request.body;
    const buffer = Buffer.isBuffer(body) ? body : Buffer.from(body as string);
    if (buffer.length > doc.sizeBytes * 1.05) {
      throw new AppError(ErrorCode.FILE_TOO_LARGE, 'Uploaded object is larger than declared size');
    }
    await fastify.storage.putObject(key, buffer, doc.mime);
    return reply.status(204).send();
  });

  fastify.post('/uploads/:id/complete', async (request) => {
    const params = parseWith(completeUploadParamsSchema, request.params);
    parseWith(completeUploadSchema, request.body ?? {});
    const ownerId = request.user!.ownerId;
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const doc = await documents.findById(params.id);
    if (!doc) throw new AppError(ErrorCode.UPLOAD_NOT_FOUND, 'Upload not found');
    const head = await fastify.storage.headObject(doc.storageKey);
    if (!head.exists) throw new AppError(ErrorCode.UPLOAD_NOT_COMPLETE, 'Object is not in storage yet');
    if (Math.abs(head.sizeBytes - doc.sizeBytes) > 1024) {
      throw new AppError(ErrorCode.UPLOAD_NOT_COMPLETE, 'Uploaded size does not match');
    }
    const jobs = JobsRepository.fromDb(fastify.mongo);
    await jobs.enqueue({
      ownerId,
      type: 'ingest',
      documentId: doc._id,
      libraryId: doc.libraryId,
      maxAttempts: 3,
      attempts: 0,
      status: 'queued',
    });
    await documents.updateStatus(doc._id, 'uploaded', { progress: 5 });
    return serializeDoc({ ...doc, status: 'uploaded', progress: 5 });
  });

  fastify.post('/documents/:id/retry', async (request) => {
    const params = parseWith(documentParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    const documents = DocumentsRepository.fromDb(fastify.mongo, ownerId);
    const doc = await documents.findById(params.id);
    if (!doc) throw new AppError(ErrorCode.NOT_FOUND, 'Document not found');
    if (doc.status !== 'failed' && doc.status !== 'rejected') {
      throw new AppError(ErrorCode.JOB_ALREADY_RUNNING, 'Document is not in a failed state');
    }
    const jobs = JobsRepository.fromDb(fastify.mongo);
    await jobs.enqueue({
      ownerId,
      type: 'ingest',
      documentId: doc._id,
      libraryId: doc.libraryId,
      maxAttempts: 3,
      attempts: 0,
      status: 'queued',
    });
    await documents.updateStatus(doc._id, 'uploaded', { errorCode: undefined, progress: 0 });
    return serializeDoc({ ...doc, status: 'uploaded', progress: 0 });
  });
};
