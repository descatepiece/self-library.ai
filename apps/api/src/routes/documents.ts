import { FastifyPluginAsync } from 'fastify';
import { AppError, ErrorCode } from '../lib/errors';
import { parseWith } from '../lib/validate';
import { DocumentsRepository } from '../repositories/documents.repo';
import { ChunksRepository } from '../repositories/chunks.repo';
import { JobsRepository } from '../repositories/jobs.repo';
import { LibrariesRepository } from '../repositories/libraries.repo';
import { deleteDocumentFully } from '../services/deletion';
import { documentParamsSchema, listDocumentsQuerySchema } from '../schemas/documents.schema';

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
    errorMessage: doc.errorCode,
    pageCount: doc.pageCount,
    detectedLanguage: doc.detectedLanguage,
    progress: doc.progress ?? 0,
    extractedSnippet: doc.extractedSnippet,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export const documentRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', fastify.authenticate);

  fastify.get('/documents', async (request) => {
    const query = parseWith(listDocumentsQuerySchema, request.query);
    const documents = DocumentsRepository.fromDb(fastify.mongo, request.user!.ownerId);
    const { requireObjectId } = await import('../lib/ids');
    const libraryId = query.libraryId ? requireObjectId(query.libraryId, 'libraryId') : undefined;
    const items = await documents.listByLibrary(libraryId, query.page, query.limit);
    return { items: items.map(serializeDoc) };
  });

  fastify.get('/documents/:id/status', async (request) => {
    const params = parseWith(documentParamsSchema, request.params);
    const documents = DocumentsRepository.fromDb(fastify.mongo, request.user!.ownerId);
    const doc = await documents.findById(params.id);
    if (!doc || doc.status === 'deleted') throw new AppError(ErrorCode.NOT_FOUND, 'Document not found');
    return serializeDoc(doc);
  });

  fastify.delete('/documents/:id', async (request, reply) => {
    const params = parseWith(documentParamsSchema, request.params);
    const ownerId = request.user!.ownerId;
    await deleteDocumentFully({
      documentId: params.id,
      documents: DocumentsRepository.fromDb(fastify.mongo, ownerId),
      chunks: ChunksRepository.fromDb(fastify.mongo, ownerId),
      jobs: JobsRepository.fromDb(fastify.mongo),
      libraries: LibrariesRepository.fromDb(fastify.mongo, ownerId),
      storage: fastify.storage,
    });
    return reply.status(204).send();
  });
};
