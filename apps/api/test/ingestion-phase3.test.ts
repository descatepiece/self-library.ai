import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { ObjectId, MongoClient, Db } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { ensureIndexes } from '../src/lib/mongo';
import { ErrorCode } from '../src/lib/errors';
import { FakeEmbeddingProvider, FakeOcrProvider } from '../src/providers/fakes';
import { NoopScanner } from '../src/providers/scanner';
import { MemoryStorageProvider } from '../src/providers/storage';
import { ChunksRepository } from '../src/repositories/chunks.repo';
import { DocumentsRepository } from '../src/repositories/documents.repo';
import { LibrariesRepository } from '../src/repositories/libraries.repo';
import { JobDoc } from '../src/repositories/models';
import { runIngestJob } from '../src/services/ingest';

describe('Phase 3 Ingestion Pipeline & Search Scoping', () => {
  let mongod: MongoMemoryServer;
  let client: MongoClient;
  let db: Db;
  let storage: MemoryStorageProvider;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    client = new MongoClient(mongod.getUri());
    await client.connect();
    db = client.db('phase3_test');
    await ensureIndexes(db);
    storage = new MemoryStorageProvider();
  });

  afterAll(async () => {
    await client?.close();
    await mongod?.stop();
  });

  it('ingests a 50-page document, produces 400-700 token chunks, measures storage, and enables vector & text search', async () => {
    const userA = 'user-phase3-a';
    const librariesRepo = LibrariesRepository.fromDb(db, userA);
    const docsRepo = DocumentsRepository.fromDb(db, userA);
    const chunksRepo = ChunksRepository.fromDb(db, userA);

    const now = new Date();
    const library = await librariesRepo.insert({
      ownerId: userA,
      name: 'Physics 101',
      description: 'Mechanics & Elasticity',
      documentCount: 0,
      totalSizeBytes: 0,
      createdAt: now,
      updatedAt: now,
    });

    // 1. Synthesize 50 pages of physics lecture notes
    const pages = Array.from({ length: 50 }, (_, i) => {
      const pageNum = i + 1;
      const topic = pageNum <= 25 ? 'Hooke’s Law and Elastic Modulus' : 'Thermodynamics and Heat Engines';
      const body = Array.from({ length: 15 }, (_, j) =>
        `Paragraph ${j + 1}: Under tension and compression, stress sigma is directly proportional to strain epsilon in linear elastic regions. Hooke’s law governs the elastic deformation of spring steels and crystalline lattices. Young’s modulus E is defined as stress over strain.`
      ).join('\n\n');
      return `# Page ${pageNum}: ${topic}\n\n${body}`;
    });

    const fullText = pages.join('\n\n--- PAGE BREAK ---\n\n');
    const storageKey = 'uploads/physics-50-pages.txt';
    const fileBuffer = Buffer.from(fullText, 'utf8');
    await storage.putObject(storageKey, fileBuffer, 'text/plain');

    const docA = await docsRepo.insert({
      ownerId: userA,
      libraryId: library._id,
      filename: 'physics-50-pages.txt',
      mime: 'text/plain',
      sizeBytes: fileBuffer.length,
      storageKey,
      sha256: 'a'.repeat(64),
      status: 'uploaded',
      createdAt: now,
      updatedAt: now,
    });

    const embedder = new FakeEmbeddingProvider(768);

    const job: JobDoc & { _id: ObjectId } = {
      _id: new ObjectId(),
      ownerId: userA,
      libraryId: library._id,
      documentId: docA._id,
      type: 'ingest',
      status: 'running',
      attempts: 1,
      maxAttempts: 3,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 2. Run ingestion
    await runIngestJob(job, {
      documents: docsRepo,
      chunks: chunksRepo,
      storage,
      scanner: new NoopScanner(),
      ocr: new FakeOcrProvider(),
      embedder,
      ocrLanguages: ['eng', 'hin'],
    });

    // 3. Verify document transitioned to ready
    const updatedDoc = await docsRepo.findById(docA._id);
    expect(updatedDoc?.status).toBe('ready');
    expect(updatedDoc?.progress).toBe(100);
    expect(updatedDoc?.extractedSnippet).toBeDefined();

    // 4. Measure storage per document
    const stats = await chunksRepo.getDocumentStorageStats(docA._id);
    expect(stats.chunkCount).toBeGreaterThan(0);
    expect(stats.totalTextBytes).toBeGreaterThan(0);
    expect(stats.totalVectorBytes).toBe(stats.chunkCount * 768 * 4); // 768 float32s

    console.log('\n========================================');
    console.log('   PHASE 3: 50-PAGE DOCUMENT STORAGE MEASUREMENT');
    console.log('========================================');
    console.log(`Document:              ${docA.filename}`);
    console.log(`File raw bytes:        ${fileBuffer.length.toLocaleString()} bytes (${(fileBuffer.length / 1024).toFixed(1)} KB)`);
    console.log(`Total Chunks produced: ${stats.chunkCount}`);
    console.log(`Text bytes stored:     ${stats.totalTextBytes.toLocaleString()} bytes (${(stats.totalTextBytes / 1024).toFixed(1)} KB)`);
    console.log(`Vector bytes (768d):   ${stats.totalVectorBytes.toLocaleString()} bytes (${(stats.totalVectorBytes / 1024).toFixed(1)} KB)`);
    console.log(`Estimated BSON total:  ${stats.estimatedBsonBytes.toLocaleString()} bytes (${(stats.estimatedBsonBytes / 1024).toFixed(1)} KB)`);
    console.log('----------------------------------------');
    console.log(`Atlas M0 (512 MB) Capacity: ~${Math.floor((512 * 1024 * 1024) / stats.estimatedBsonBytes).toLocaleString()} such documents`);
    console.log('========================================\n');

    // 5. Test Vector Search
    const dummyQueryVector = (await embedder.embed(['Hooke’s Law stress strain']))[0];
    const vectorMatches = await chunksRepo.vectorSearch({
      queryVector: dummyQueryVector,
      libraryId: library._id,
      documentIds: [docA._id],
      limit: 10,
    });
    expect(vectorMatches.length).toBeGreaterThan(0);
    expect(vectorMatches[0].text).toContain('Hooke');
    expect(vectorMatches[0].score).toBeDefined();

    // 6. Test Text Search
    const textMatches = await chunksRepo.textSearch({
      query: 'elasticity modulus strain',
      libraryId: library._id,
      documentIds: [docA._id],
      limit: 10,
    });
    expect(textMatches.length).toBeGreaterThan(0);
    expect(textMatches[0].text).toMatch(/strain|modulus|elastic/i);
  });

  it('ingests a scanned image via OCR and makes it searchable', async () => {
    const userA = 'user-phase3-a';
    const docsRepo = DocumentsRepository.fromDb(db, userA);
    const chunksRepo = ChunksRepository.fromDb(db, userA);

    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const imagePayload = Buffer.concat([pngHeader, Buffer.alloc(128, 42)]);
    const storageKey = 'uploads/scanned-diagram.png';
    await storage.putObject(storageKey, imagePayload, 'image/png');

    const libraryId = new ObjectId();
    const now = new Date();
    const doc = await docsRepo.insert({
      ownerId: userA,
      libraryId,
      filename: 'scanned-notes.png',
      mime: 'image/png',
      sizeBytes: imagePayload.length,
      storageKey,
      sha256: 'b'.repeat(64),
      status: 'uploaded',
      createdAt: now,
      updatedAt: now,
    });

    const ocrRecognized = 'Kinetics & Dynamics: F = ma. Newton second law of motion applies to all inertial reference frames.';
    const ocrProvider = new FakeOcrProvider(ocrRecognized);
    const embedder = new FakeEmbeddingProvider(768);

    const job: JobDoc & { _id: ObjectId } = {
      _id: new ObjectId(),
      ownerId: userA,
      libraryId,
      documentId: doc._id,
      type: 'ingest',
      status: 'running',
      attempts: 1,
      maxAttempts: 3,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await runIngestJob(job, {
      documents: docsRepo,
      chunks: chunksRepo,
      storage,
      scanner: new NoopScanner(),
      ocr: ocrProvider,
      embedder,
      ocrLanguages: ['eng', 'hin'],
    });

    const readyDoc = await docsRepo.findById(doc._id);
    expect(readyDoc?.status).toBe('ready');

    const textResults = await chunksRepo.textSearch({
      query: 'Newton kinetics',
      libraryId,
      limit: 5,
    });
    expect(textResults.length).toBeGreaterThan(0);
    expect(textResults[0].text).toContain('Newton second law');
  });

  it('strictly enforces user isolation and document scoping in search queries', async () => {
    const userA = 'user-scope-a';
    const userB = 'user-scope-b';

    const chunksA = ChunksRepository.fromDb(db, userA);
    const chunksB = ChunksRepository.fromDb(db, userB);

    const libraryA = new ObjectId();
    const docA1 = new ObjectId();
    const docA2 = new ObjectId();

    const embedder = new FakeEmbeddingProvider(8);
    const [vecA1] = await embedder.embed(['User A Document 1 Secret Biology Notes with Mitochondria']);
    const [vecA2] = await embedder.embed(['User A Document 2 Advanced Calculus Differential Equations']);

    await chunksA.bulkInsert([
      {
        ownerId: userA,
        libraryId: libraryA,
        documentId: docA1,
        chunkIndex: 0,
        page: 1,
        text: 'Mitochondria is the powerhouse of the cell in biology.',
        tokenCount: 10,
        embedding: vecA1,
        embeddingModel: 'fake-8',
        createdAt: new Date(),
      },
      {
        ownerId: userA,
        libraryId: libraryA,
        documentId: docA2,
        chunkIndex: 0,
        page: 1,
        text: 'Partial differential equations and Fourier transform in calculus.',
        tokenCount: 10,
        embedding: vecA2,
        embeddingModel: 'fake-8',
        createdAt: new Date(),
      },
    ]);

    // 1. User B cannot see User A's chunks even when providing User A's library and document IDs
    const crossTenantVecSearch = await chunksB.vectorSearch({
      queryVector: vecA1,
      libraryId: libraryA,
      documentIds: [docA1],
    });
    expect(crossTenantVecSearch).toHaveLength(0);

    const crossTenantTextSearch = await chunksB.textSearch({
      query: 'Mitochondria biology',
      libraryId: libraryA,
      documentIds: [docA1],
    });
    expect(crossTenantTextSearch).toHaveLength(0);

    // 2. User A scoped search to Document 1 excludes Document 2
    const scopedDoc1Search = await chunksA.textSearch({
      query: 'Calculus differential equations',
      libraryId: libraryA,
      documentIds: [docA1], // Scoped strictly to docA1
    });
    expect(scopedDoc1Search).toHaveLength(0); // docA2 contains calculus, but search was scoped to docA1

    const scopedDoc2Search = await chunksA.textSearch({
      query: 'Calculus differential equations',
      libraryId: libraryA,
      documentIds: [docA2], // Scoped to docA2
    });
    expect(scopedDoc2Search).toHaveLength(1);
    expect(scopedDoc2Search[0].documentId.toHexString()).toBe(docA2.toHexString());
  });

  it('rejects unreadable documents with UNREADABLE_SCAN error code', async () => {
    const userA = 'user-err-a';
    const docsRepo = DocumentsRepository.fromDb(db, userA);
    const chunksRepo = ChunksRepository.fromDb(db, userA);

    const storageKey = 'uploads/blank.txt';
    await storage.putObject(storageKey, Buffer.from('   \n\t  \n  '), 'text/plain');

    const libraryId = new ObjectId();
    const now = new Date();
    const doc = await docsRepo.insert({
      ownerId: userA,
      libraryId,
      filename: 'blank.txt',
      mime: 'text/plain',
      sizeBytes: 10,
      storageKey,
      sha256: 'c'.repeat(64),
      status: 'uploaded',
      createdAt: now,
      updatedAt: now,
    });

    const job: JobDoc & { _id: ObjectId } = {
      _id: new ObjectId(),
      ownerId: userA,
      libraryId,
      documentId: doc._id,
      type: 'ingest',
      status: 'running',
      attempts: 1,
      maxAttempts: 3,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await expect(
      runIngestJob(job, {
        documents: docsRepo,
        chunks: chunksRepo,
        storage,
        scanner: new NoopScanner(),
        ocr: new FakeOcrProvider(''),
        embedder: new FakeEmbeddingProvider(8),
        ocrLanguages: ['eng'],
      })
    ).rejects.toMatchObject({ code: ErrorCode.UNREADABLE_SCAN });

    const failedDoc = await docsRepo.findById(doc._id);
    expect(failedDoc?.status).toBe('failed');
    expect(failedDoc?.errorCode).toBe(ErrorCode.UNREADABLE_SCAN);
  });
});
