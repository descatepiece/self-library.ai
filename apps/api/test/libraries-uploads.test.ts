import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { ObjectId } from 'mongodb';
import { startTestApp, startTestDb, signUp } from './helpers';
import { DocumentsRepository } from '../src/repositories/documents.repo';
import { ChunksRepository } from '../src/repositories/chunks.repo';
import { JobsRepository } from '../src/repositories/jobs.repo';
import { LibrariesRepository } from '../src/repositories/libraries.repo';
import { deleteDocumentFully } from '../src/services/deletion';
import { runIngestJob } from '../src/services/ingest';
import { NoopScanner } from '../src/providers/scanner';
import { FakeEmbeddingProvider, FakeOcrProvider } from '../src/providers/fakes';

describe('Phase 2: Libraries, Uploads & Deletion Lifecycle', () => {
  let ctx: Awaited<ReturnType<typeof startTestDb>>;
  let appCtx: Awaited<ReturnType<typeof startTestApp>>;
  let token: string;
  let ownerId: string;
  let libraryId: string;

  beforeAll(async () => {
    ctx = await startTestDb();
    appCtx = await startTestApp(ctx.db);

    const res = await signUp(appCtx.app, 'student.phase2@example.com');
    token = res.cookies.find((c) => c.name === 'session')!.value;
    ownerId = res.json().user.id;

    // Create a library
    const libRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/libraries',
      cookies: { session: token },
      payload: { name: 'Engineering Mechanics', description: 'Statics & Dynamics' },
    });
    expect(libRes.statusCode).toBe(200);
    libraryId = libRes.json().id;
  });

  afterAll(async () => {
    await appCtx.app.close();
    await ctx.client.close();
    await ctx.mongod.stop();
  });

  it('runs complete upload lifecycle: initiate -> upload bytes -> complete -> process -> ready', async () => {
    // 1. Initiate upload
    const filename = 'sample_notes.txt';
    const content = Buffer.from('Chapter 1: Newton laws of motion. First law: inertia. Second law: F=ma. Third law: action reaction.');
    const initRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/uploads',
      cookies: { session: token },
      payload: {
        libraryId,
        filename,
        mime: 'text/plain',
        sizeBytes: content.length,
        sha256: 'c'.repeat(64),
      },
    });
    expect(initRes.statusCode).toBe(200);
    const { documentId, storageKey } = initRes.json();
    expect(documentId).toBeTruthy();

    // 2. Put bytes into storage
    await appCtx.storage.putObject(storageKey, content, 'text/plain');

    // 3. Complete upload
    const completeRes = await appCtx.app.inject({
      method: 'POST',
      url: `/v1/uploads/${documentId}/complete`,
      cookies: { session: token },
    });
    expect(completeRes.statusCode).toBe(200);
    expect(completeRes.json().status).toBe('uploaded');

    // 4. Worker claims job and runs ingestion pipeline
    const jobs = JobsRepository.fromDb(ctx.db);
    const job = await jobs.claimNext('test-worker-1');
    expect(job).not.toBeNull();
    expect(job?.documentId?.toHexString()).toBe(documentId);

    const docsRepo = DocumentsRepository.fromDb(ctx.db, ownerId);
    const chunksRepo = ChunksRepository.fromDb(ctx.db, ownerId);

    await runIngestJob(job!, {
      documents: docsRepo,
      chunks: chunksRepo,
      storage: appCtx.storage,
      scanner: new NoopScanner(),
      ocr: new FakeOcrProvider('OCR text'),
      embedder: new FakeEmbeddingProvider(),
      ocrLanguages: ['eng'],
    });

    // 5. Verify document status transitioned to 'ready' with progress 100%
    const statusRes = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/documents/${documentId}/status`,
      cookies: { session: token },
    });
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.json().status).toBe('ready');
    expect(statusRes.json().progress).toBe(100);
    expect(statusRes.json().extractedSnippet).toContain('Newton');

    // Verify chunks exist in DB
    const chunks = await chunksRepo.findMany({ documentId: new ObjectId(documentId) });
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0].embedding.length).toBe(8);

    // 6. Delete document: tombstoned immediately, hides from search/status, deletes chunks and object
    const delRes = await appCtx.app.inject({
      method: 'DELETE',
      url: `/v1/documents/${documentId}`,
      cookies: { session: token },
    });
    expect(delRes.statusCode).toBe(204);

    // Immediate 404 on status lookup
    const statusAfterDel = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/documents/${documentId}/status`,
      cookies: { session: token },
    });
    expect(statusAfterDel.statusCode).toBe(404);

    // Chunks removed
    const chunksAfterDel = await chunksRepo.findMany({ documentId: new ObjectId(documentId) });
    expect(chunksAfterDel.length).toBe(0);

    // Storage object removed
    const head = await appCtx.storage.headObject(storageKey);
    expect(head.exists).toBe(false);
  });

  it('handles simulated partial failure during deletion and retries safely without touching other docs', async () => {
    const docsRepo = DocumentsRepository.fromDb(ctx.db, ownerId);
    const chunksRepo = ChunksRepository.fromDb(ctx.db, ownerId);
    const jobsRepo = JobsRepository.fromDb(ctx.db);
    const libsRepo = LibrariesRepository.fromDb(ctx.db, ownerId);

    // Create Doc 1 (target for deletion)
    const doc1 = await docsRepo.insert({
      ownerId,
      libraryId: new ObjectId(libraryId),
      filename: 'doc1.txt',
      mime: 'text/plain',
      sizeBytes: 50,
      storageKey: 'uploads/doc1.txt',
      sha256: '1'.repeat(64),
      status: 'ready',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await appCtx.storage.putObject(doc1.storageKey, Buffer.from('doc 1 text'), 'text/plain');
    await chunksRepo.bulkInsert([
      {
        ownerId,
        libraryId: new ObjectId(libraryId),
        documentId: doc1._id,
        chunkIndex: 0,
        page: 1,
        text: 'doc 1 chunk',
        tokenCount: 3,
        embedding: [0.1],
        embeddingModel: 'test',
        createdAt: new Date(),
      },
    ]);

    // Create Doc 2 (unrelated document that must NOT be touched)
    const doc2 = await docsRepo.insert({
      ownerId,
      libraryId: new ObjectId(libraryId),
      filename: 'doc2.txt',
      mime: 'text/plain',
      sizeBytes: 100,
      storageKey: 'uploads/doc2.txt',
      sha256: '2'.repeat(64),
      status: 'ready',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await appCtx.storage.putObject(doc2.storageKey, Buffer.from('doc 2 text'), 'text/plain');
    await chunksRepo.bulkInsert([
      {
        ownerId,
        libraryId: new ObjectId(libraryId),
        documentId: doc2._id,
        chunkIndex: 0,
        page: 1,
        text: 'doc 2 chunk',
        tokenCount: 3,
        embedding: [0.2],
        embeddingModel: 'test',
        createdAt: new Date(),
      },
    ]);

    // Flaky storage that fails on first deleteObject attempt
    let failOnce = true;
    const flakyStorage = {
      ...appCtx.storage,
      async deleteObject(key: string) {
        if (failOnce && key === doc1.storageKey) {
          failOnce = false;
          throw new Error('Temporary storage timeout (simulated)');
        }
        return appCtx.storage.deleteObject(key);
      },
    };

    // First attempt: logs warning on storage failure, but marks tombstone
    await deleteDocumentFully({
      documentId: doc1._id.toHexString(),
      documents: docsRepo,
      chunks: chunksRepo,
      jobs: jobsRepo,
      libraries: libsRepo,
      storage: flakyStorage,
    });

    // Doc1 is already tombstoned and chunks are already gone
    const checkTombstone = await docsRepo.findById(doc1._id);
    expect(checkTombstone?.status).toBe('deleted');
    expect(await chunksRepo.findMany({ documentId: doc1._id })).toHaveLength(0);

    // Retry attempt: succeeds completely
    await deleteDocumentFully({
      documentId: doc1._id.toHexString(),
      documents: docsRepo,
      chunks: chunksRepo,
      jobs: jobsRepo,
      libraries: libsRepo,
      storage: flakyStorage,
    });
    expect((await appCtx.storage.headObject(doc1.storageKey)).exists).toBe(false);

    // CRITICAL: Unrelated Doc 2 must be completely untouched
    const checkDoc2 = await docsRepo.findById(doc2._id);
    expect(checkDoc2?.status).toBe('ready');
    const doc2Chunks = await chunksRepo.findMany({ documentId: doc2._id });
    expect(doc2Chunks).toHaveLength(1);
    expect((await appCtx.storage.headObject(doc2.storageKey)).exists).toBe(true);
  });
});

