import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { ObjectId } from 'mongodb';
import { startTestApp, startTestDb, signUp } from './helpers';
import { LibrariesRepository } from '../src/repositories/libraries.repo';
import { DocumentsRepository } from '../src/repositories/documents.repo';

describe('Cross-Tenant Security Isolation Harness', () => {
  let ctx: Awaited<ReturnType<typeof startTestDb>>;
  let appCtx: Awaited<ReturnType<typeof startTestApp>>;
  let tokenA: string;
  let tokenB: string;
  let userAId: string;
  let userBId: string;
  let libAId: string;
  let docAId: string;

  beforeAll(async () => {
    ctx = await startTestDb();
    appCtx = await startTestApp(ctx.db);

    // 1. Sign up User A
    const resA = await signUp(appCtx.app, 'alice@test.com');
    expect(resA.statusCode).toBe(200);
    const cookieA = resA.cookies.find((c) => c.name === 'session');
    tokenA = cookieA!.value;
    userAId = resA.json().user.id;

    // 2. Sign up User B
    const resB = await signUp(appCtx.app, 'bob@test.com');
    expect(resB.statusCode).toBe(200);
    const cookieB = resB.cookies.find((c) => c.name === 'session');
    tokenB = cookieB!.value;
    userBId = resB.json().user.id;

    // 3. User A creates a library
    const libRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/libraries',
      cookies: { session: tokenA },
      payload: { name: 'Alice Private Notes', description: 'Confidential' },
    });
    expect(libRes.statusCode).toBe(200);
    libAId = libRes.json().id;

    // 4. User A creates a document in that library
    const docRes = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/uploads',
      cookies: { session: tokenA },
      payload: {
        libraryId: libAId,
        filename: 'alice_secret.pdf',
        mime: 'application/pdf',
        sizeBytes: 1024,
        sha256: 'a'.repeat(64),
      },
    });
    expect(docRes.statusCode).toBe(200);
    docAId = docRes.json().documentId;
  });

  afterAll(async () => {
    await appCtx.app.close();
    await ctx.client.close();
    await ctx.mongod.stop();
  });

  it('prevents User B from reading User A’s library by ID (must return 404)', async () => {
    const res = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/libraries/${libAId}`,
      cookies: { session: tokenB },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
    expect(res.json().error.message).not.toContain('Alice');
  });

  it('prevents User B from listing User A’s library in GET /libraries', async () => {
    const res = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/libraries',
      cookies: { session: tokenB },
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    const libs = Array.isArray(data) ? data : data.items || [];
    expect(libs.some((l: { id: string }) => l.id === libAId)).toBe(false);
  });

  it('prevents User B from updating User A’s library (must return 404)', async () => {
    const res = await appCtx.app.inject({
      method: 'PATCH',
      url: `/v1/libraries/${libAId}`,
      cookies: { session: tokenB },
      payload: { name: 'Hacked by Bob' },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
  });

  it('prevents User B from deleting User A’s library (must return 404)', async () => {
    const res = await appCtx.app.inject({
      method: 'DELETE',
      url: `/v1/libraries/${libAId}`,
      cookies: { session: tokenB },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');

    // Verify library still exists for User A
    const checkA = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/libraries/${libAId}`,
      cookies: { session: tokenA },
    });
    expect(checkA.statusCode).toBe(200);
  });

  it('prevents User B from reading User A’s document status (must return 404)', async () => {
    const res = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/documents/${docAId}/status`,
      cookies: { session: tokenB },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
  });

  it('prevents User B from deleting User A’s document (must return 404)', async () => {
    const res = await appCtx.app.inject({
      method: 'DELETE',
      url: `/v1/documents/${docAId}`,
      cookies: { session: tokenB },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
  });

  it('prevents User B from uploading to User A’s library (must return 404)', async () => {
    const res = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/uploads',
      cookies: { session: tokenB },
      payload: {
        libraryId: libAId,
        filename: 'malicious.pdf',
        mime: 'application/pdf',
        sizeBytes: 2048,
        sha256: 'b'.repeat(64),
      },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
  });

  it('database repository layer strictly enforces tenant separation', async () => {
    const docsRepoA = DocumentsRepository.fromDb(ctx.db, userAId);
    const docsRepoB = DocumentsRepository.fromDb(ctx.db, userBId);

    const docForA = await docsRepoA.findById(new ObjectId(docAId));
    expect(docForA).not.toBeNull();
    expect(docForA?.ownerId).toBe(userAId);

    const docForB = await docsRepoB.findById(new ObjectId(docAId));
    expect(docForB).toBeNull();

    const libsRepoA = LibrariesRepository.fromDb(ctx.db, userAId);
    const libsRepoB = LibrariesRepository.fromDb(ctx.db, userBId);

    expect(await libsRepoA.findById(new ObjectId(libAId))).not.toBeNull();
    expect(await libsRepoB.findById(new ObjectId(libAId))).toBeNull();
  });
});
