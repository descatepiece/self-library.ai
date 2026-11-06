import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { LibrariesRepository } from '../src/repositories/libraries.repo';
import { DocumentsRepository } from '../src/repositories/documents.repo';
import { ChunksRepository } from '../src/repositories/chunks.repo';
import { JobsRepository } from '../src/repositories/jobs.repo';
import { UsersRepository } from '../src/repositories/users.repo';
import { startTestDb } from './helpers';

describe('scoped repositories', () => {
  let ctx: Awaited<ReturnType<typeof startTestDb>>;

  beforeAll(async () => {
    ctx = await startTestDb();
  });

  afterAll(async () => {
    await ctx.client.close();
    await ctx.mongod.stop();
  });

  it('never returns another owner’s library', async () => {
    const a = LibrariesRepository.fromDb(ctx.db, 'owner-a');
    const b = LibrariesRepository.fromDb(ctx.db, 'owner-b');
    const libA = await a.insert({
      ownerId: 'owner-a',
      name: 'A notes',
      documentCount: 0,
      totalSizeBytes: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const stolen = await b.findById(libA._id);
    expect(stolen).toBeNull();
    const listed = await b.list();
    expect(listed).toHaveLength(0);
  });

  it('bulk-inserts chunks and deletes them by document', async () => {
    const ownerId = 'owner-a';
    const chunks = ChunksRepository.fromDb(ctx.db, ownerId);
    const documentId = new ObjectId();
    const libraryId = new ObjectId();
    const inserted = await chunks.bulkInsert([
      {
        ownerId,
        libraryId,
        documentId,
        chunkIndex: 0,
        page: 1,
        text: 'one',
        tokenCount: 1,
        embedding: [0.1, 0.2],
        embeddingModel: 'fake',
        createdAt: new Date(),
      },
      {
        ownerId,
        libraryId,
        documentId,
        chunkIndex: 1,
        page: 1,
        text: 'two',
        tokenCount: 1,
        embedding: [0.2, 0.1],
        embeddingModel: 'fake',
        createdAt: new Date(),
      },
    ]);
    expect(inserted).toBe(2);
    const removed = await chunks.deleteByDocument(documentId);
    expect(removed).toBe(2);
  });

  it('scopes document lookups by owner', async () => {
    const docsA = DocumentsRepository.fromDb(ctx.db, 'owner-a');
    const docsB = DocumentsRepository.fromDb(ctx.db, 'owner-b');
    const created = await docsA.insert({
      ownerId: 'owner-a',
      libraryId: new ObjectId(),
      filename: 'a.txt',
      mime: 'text/plain',
      sizeBytes: 10,
      storageKey: 'uploads/a.txt',
      sha256: 'b'.repeat(64),
      status: 'uploaded',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(await docsB.findById(created._id)).toBeNull();
    expect(await docsA.findById(created._id)).not.toBeNull();
  });

  it('leases ingest jobs once and releases them on failure retry', async () => {
    const jobs = JobsRepository.fromDb(ctx.db);
    const documentId = new ObjectId();
    await jobs.enqueue({
      ownerId: 'owner-a',
      type: 'ingest',
      documentId,
      maxAttempts: 3,
      attempts: 0,
      status: 'queued',
    });

    const first = await jobs.claimNext('worker-1', 'ingest');
    const second = await jobs.claimNext('worker-2', 'ingest');
    expect(first).toBeTruthy();
    expect(second).toBeNull();

    await jobs.markFailed(first!._id, 'embed failed', true);
    const retried = await jobs.claimNext('worker-2', 'ingest');
    expect(retried?._id.toHexString()).toBe(first!._id.toHexString());
    expect(retried?.attempts).toBeGreaterThan(first!.attempts);
  });

  it('stores users by email and updates profile fields', async () => {
    const users = UsersRepository.fromDb(ctx.db);
    const created = await users.create({
      email: 'student@test.com',
      passwordHash: 'hash',
      name: 'Aarav',
      preferredLanguage: 'hinglish',
      plan: 'free',
      isMinor: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const found = await users.findByEmail('STUDENT@test.com');
    expect(found?._id.toHexString()).toBe(created._id.toHexString());
    await users.updateProfile(created._id, { name: 'Aarav S', preferredLanguage: 'en' });
    const updated = await users.findById(created._id);
    expect(updated?.name).toBe('Aarav S');
    expect(updated?.preferredLanguage).toBe('en');
  });

  it('hides tombstoned documents from library listings', async () => {
    const docs = DocumentsRepository.fromDb(ctx.db, 'owner-a');
    const libraryId = new ObjectId();
    const created = await docs.insert({
      ownerId: 'owner-a',
      libraryId,
      filename: 'gone.txt',
      mime: 'text/plain',
      sizeBytes: 4,
      storageKey: 'uploads/gone.txt',
      sha256: 'c'.repeat(64),
      status: 'ready',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await docs.tombstone(created._id);
    const listed = await docs.listByLibrary(libraryId);
    expect(listed).toHaveLength(0);
  });
});
