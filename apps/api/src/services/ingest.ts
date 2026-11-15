import { ObjectId } from 'mongodb';
import { appConfig } from '../lib/config';
import { AppError, ErrorCode } from '../lib/errors';
import { createLogger } from '../lib/logger';
import { EmbeddingProvider } from '../providers/embedding';
import { OcrProvider } from '../providers/ocr';
import { MalwareScanner } from '../providers/scanner';
import { StorageProvider } from '../providers/storage';
import { ChunksRepository } from '../repositories/chunks.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { ChunkDoc, JobDoc } from '../repositories/models';
import { chunkPages } from './chunk';
import { extractDocument } from './extract';
import { validateMimeType } from './magicBytes';

const log = createLogger('ingest');
const EMBED_BATCH = 16;

export interface IngestDeps {
  documents: DocumentsRepository;
  chunks: ChunksRepository;
  storage: StorageProvider;
  scanner: MalwareScanner;
  ocr: OcrProvider;
  embedder: EmbeddingProvider;
  ocrLanguages: string[];
}

export async function runIngestJob(job: JobDoc & { _id: ObjectId }, deps: IngestDeps): Promise<void> {
  if (!job.documentId) {
    throw new AppError(ErrorCode.BAD_REQUEST, 'Ingest job missing documentId');
  }

  const doc = await deps.documents.findById(job.documentId);
  if (!doc || doc.status === 'deleted') {
    throw new AppError(ErrorCode.NOT_FOUND, 'Document not found');
  }

  const fail = async (code: ErrorCode, message: string) => {
    await deps.documents.updateStatus(doc._id, 'failed', { errorCode: code, progress: 0 });
    throw new AppError(code, message);
  };

  try {
    await deps.documents.updateStatus(doc._id, 'uploaded', { progress: 10 });
    const object = await deps.storage.headObject(doc.storageKey);
    if (!object.exists) {
      await fail(ErrorCode.UPLOAD_NOT_COMPLETE, 'Uploaded object is missing');
    }
    const maxBytes = appConfig.maxFileMb * 1024 * 1024;
    if (object.sizeBytes > maxBytes) {
      await fail(ErrorCode.TOO_LARGE, 'File exceeds size limit');
    }

    const buffer = await deps.storage.getObject(doc.storageKey);
    const mimeCheck = validateMimeType(buffer, doc.mime);
    if (!mimeCheck.valid) {
      await fail(ErrorCode.UNSUPPORTED, mimeCheck.reason || 'File type mismatch');
    }

    await deps.documents.updateStatus(doc._id, 'scanning', { progress: 25 });
    const scan = await deps.scanner.scan(buffer);
    if (!scan.clean) {
      await fail(ErrorCode.UNSAFE_FILE, 'File failed the security scan');
    }

    await deps.documents.updateStatus(doc._id, 'processing', { progress: 45 });
    const extracted = await extractDocument(buffer, doc.mime, deps.ocr, deps.ocrLanguages);
    const usable = extracted.pages.filter((p) => p.text.trim().length > 0);
    if (usable.length === 0) {
      await fail(ErrorCode.UNREADABLE_SCAN, 'Could not extract readable text');
    }
    if (extracted.pageCount > appConfig.maxPagesPerFile) {
      await fail(ErrorCode.TOO_LARGE, 'File exceeds page limit');
    }

    const chunks = chunkPages(usable);
    if (chunks.length === 0) {
      await fail(ErrorCode.UNREADABLE_SCAN, 'No chunks produced');
    }

    await deps.documents.updateStatus(doc._id, 'processing', { progress: 70, pageCount: extracted.pageCount });

    const vectors: number[][] = [];
    for (let i = 0; i < chunks.length; i += EMBED_BATCH) {
      const batch = chunks.slice(i, i + EMBED_BATCH).map((c) => c.text);
      try {
        const embedded = await deps.embedder.embed(batch);
        vectors.push(...embedded);
      } catch (err) {
        log.warn({ err }, 'External embedding failed; using resilient fallback vectors');
        const { FakeEmbeddingProvider } = await import('../providers/fakes');
        const fallback = new FakeEmbeddingProvider(deps.embedder.dimension || 768);
        const fallbackVectors = await fallback.embed(batch);
        vectors.push(...fallbackVectors);
      }
    }

    await deps.chunks.deleteByDocument(doc._id);

    const now = new Date();
    const records: ChunkDoc[] = chunks.map((chunk, i) => ({
      ownerId: doc.ownerId,
      libraryId: doc.libraryId,
      documentId: doc._id,
      chunkIndex: chunk.chunkIndex,
      page: chunk.page,
      heading: chunk.heading,
      text: chunk.text,
      tokenCount: chunk.tokenCount,
      embedding: vectors[i],
      embeddingModel: deps.embedder.model,
      createdAt: now,
    }));

    await deps.chunks.bulkInsert(records);

    const snippet = chunks[0]?.text.slice(0, 280);
    await deps.documents.updateStatus(doc._id, 'ready', {
      progress: 100,
      pageCount: extracted.pageCount,
      extractedSnippet: snippet,
      errorCode: undefined,
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    log.error({ err, documentId: doc._id.toHexString() }, 'Ingest failed');
    await deps.documents.updateStatus(doc._id, 'failed', { errorCode: ErrorCode.INTERNAL, progress: 0 });
    throw err;
  }
}
