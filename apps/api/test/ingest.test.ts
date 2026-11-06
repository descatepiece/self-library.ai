import { describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { ErrorCode } from '../src/lib/errors';
import { FakeEmbeddingProvider, FakeOcrProvider } from '../src/providers/fakes';
import { NoopScanner } from '../src/providers/scanner';
import { MemoryStorageProvider } from '../src/providers/storage';
import { ChunkDoc, DocumentDoc } from '../src/repositories/models';
import { chunkPages } from '../src/services/chunk';
import { cleanText } from '../src/services/clean';
import { runIngestJob } from '../src/services/ingest';
import { validateMimeType } from '../src/services/magicBytes';

function makeDoc(overrides: Partial<DocumentDoc> & { _id?: ObjectId } = {}) {
  return {
    _id: overrides._id ?? new ObjectId(),
    ownerId: 'user-1',
    libraryId: new ObjectId(),
    filename: 'notes.txt',
    mime: 'text/plain',
    sizeBytes: 100,
    storageKey: 'uploads/abc.txt',
    sha256: 'a'.repeat(64),
    status: 'uploaded' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function fakeRepos(doc: ReturnType<typeof makeDoc>, chunksStore: ChunkDoc[]) {
  return {
    documents: {
      async findById() {
        return doc as any;
      },
      async updateStatus(_id: ObjectId, status: string, extra: Record<string, unknown> = {}) {
        Object.assign(doc, { status, ...extra });
      },
    },
    chunks: {
      async deleteByDocument() {
        chunksStore.length = 0;
        return 0;
      },
      async bulkInsert(docs: ChunkDoc[]) {
        chunksStore.push(...docs);
        return docs.length;
      },
    },
  };
}

describe('cleanText', () => {
  it('normalises NFC and drops repeated headers', () => {
    const raw = 'Header\nbody one\nHeader\nbody two\nHeader\n';
    const cleaned = cleanText(raw);
    expect(cleaned).not.toMatch(/Header[\s\S]*Header/);
    expect(cleaned).toContain('body one');
  });
});

describe('chunkPages', () => {
  it('splits long pages into overlapping chunks', () => {
    const text = Array.from({ length: 80 }, (_, i) => `Sentence number ${i} about elasticity and strain.`).join(' ');
    const chunks = chunkPages([{ page: 1, text }]);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].chunkIndex).toBe(0);
    expect(chunks[0].tokenCount).toBeGreaterThan(0);
  });
});

describe('validateMimeType', () => {
  it('accepts PDF magic bytes', () => {
    const buf = Buffer.concat([Buffer.from('%PDF-1.7'), Buffer.alloc(20)]);
    const result = validateMimeType(buf, 'application/pdf');
    expect(result.valid).toBe(true);
  });

  it('rejects mismatched magic bytes', () => {
    const buf = Buffer.from('%PDF-1.7 extra');
    const result = validateMimeType(buf, 'image/png');
    expect(result.valid).toBe(false);
  });
});

describe('runIngestJob', () => {
  it('scans, extracts, embeds, and bulk-inserts chunks', async () => {
    const storage = new MemoryStorageProvider();
    const body = Buffer.from('Hooke’s Law: stress is proportional to strain. '.repeat(40));
    await storage.putObject('uploads/abc.txt', body, 'text/plain');
    const doc = makeDoc({ sizeBytes: body.length });
    const chunksStore: ChunkDoc[] = [];
    const repos = fakeRepos(doc, chunksStore);

    await runIngestJob(
      {
        _id: new ObjectId(),
        ownerId: 'user-1',
        type: 'ingest',
        status: 'running',
        documentId: doc._id,
        libraryId: doc.libraryId,
        attempts: 1,
        maxAttempts: 3,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        documents: repos.documents as any,
        chunks: repos.chunks as any,
        storage,
        scanner: new NoopScanner(),
        ocr: new FakeOcrProvider(),
        embedder: new FakeEmbeddingProvider(8),
        ocrLanguages: ['eng'],
      },
    );

    expect(doc.status).toBe('ready');
    expect(chunksStore.length).toBeGreaterThan(0);
    expect(chunksStore[0].embedding.length).toBe(8);
    expect(chunksStore[0].text).toContain('Hooke');
  });

  it('marks UNSAFE_FILE when the scanner rejects the buffer', async () => {
    const storage = new MemoryStorageProvider();
    const body = Buffer.from('virus');
    await storage.putObject('uploads/abc.txt', body, 'text/plain');
    const doc = makeDoc({ sizeBytes: body.length });
    const chunksStore: ChunkDoc[] = [];
    const repos = fakeRepos(doc, chunksStore);

    await expect(
      runIngestJob(
        {
          _id: new ObjectId(),
          ownerId: 'user-1',
          type: 'ingest',
          status: 'running',
          documentId: doc._id,
          attempts: 1,
          maxAttempts: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          documents: repos.documents as any,
          chunks: repos.chunks as any,
          storage,
          scanner: { scan: async () => ({ clean: false, skipped: false, signature: 'Eicar' }) },
          ocr: new FakeOcrProvider(),
          embedder: new FakeEmbeddingProvider(8),
          ocrLanguages: ['eng'],
        },
      ),
    ).rejects.toMatchObject({ code: ErrorCode.UNSAFE_FILE });
    expect(doc.status).toBe('failed');
    expect(doc.errorCode).toBe(ErrorCode.UNSAFE_FILE);
  });

  it('runs OCR on images then embeds and bulk-inserts', async () => {
    const storage = new MemoryStorageProvider();
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const body = Buffer.concat([pngHeader, Buffer.alloc(64, 1)]);
    await storage.putObject('uploads/scan.png', body, 'image/png');
    const doc = makeDoc({
      filename: 'scan.png',
      mime: 'image/png',
      storageKey: 'uploads/scan.png',
      sizeBytes: body.length,
    });
    const chunksStore: ChunkDoc[] = [];
    const repos = fakeRepos(doc, chunksStore);
    const ocr = new FakeOcrProvider('OCR line: stress is proportional to strain. '.repeat(20));

    await runIngestJob(
      {
        _id: new ObjectId(),
        ownerId: 'user-1',
        type: 'ingest',
        status: 'running',
        documentId: doc._id,
        libraryId: doc.libraryId,
        attempts: 1,
        maxAttempts: 3,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        documents: repos.documents as any,
        chunks: repos.chunks as any,
        storage,
        scanner: new NoopScanner(),
        ocr,
        embedder: new FakeEmbeddingProvider(8),
        ocrLanguages: ['eng', 'hin'],
      },
    );

    expect(doc.status).toBe('ready');
    expect(chunksStore.length).toBeGreaterThan(0);
    expect(chunksStore[0].text).toContain('OCR line');
    expect(chunksStore[0].embedding.length).toBe(8);
  });
});
