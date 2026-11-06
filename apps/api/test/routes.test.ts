import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { signUp, startTestApp, startTestDb } from './helpers';

describe('API endpoints', () => {
  let ctx: Awaited<ReturnType<typeof startTestDb>>;
  let appCtx: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    ctx = await startTestDb();
    appCtx = await startTestApp(ctx.db);
  });

  afterAll(async () => {
    await appCtx.app.close();
    await ctx.client.close();
    await ctx.mongod.stop();
  });

  it('reports health', async () => {
    const res = await appCtx.app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
  });

  it('rejects invalid signup payloads via Zod', async () => {
    const res = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/signup',
      payload: { email: 'nope', password: 'short', name: '' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('signs up, reads /me, and lists libraries', async () => {
    const signup = await signUp(appCtx.app);
    expect(signup.statusCode).toBe(200);
    const cookie = signup.cookies.find((c) => c.name === 'session');
    expect(cookie?.value).toBeTruthy();

    const me = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/me',
      cookies: { session: cookie!.value },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().email).toBe('a@test.com');

    const created = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/libraries',
      cookies: { session: cookie!.value },
      payload: { name: 'Physics' },
    });
    expect(created.statusCode).toBe(200);
    expect(created.json().name).toBe('Physics');

    const listed = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/libraries',
      cookies: { session: cookie!.value },
    });
    expect(listed.json().items).toHaveLength(1);
  });

  it('uploads a text file, completes, and runs ingest inline', async () => {
    const signup = await signUp(appCtx.app, 'b@test.com');
    const cookie = signup.cookies.find((c) => c.name === 'session')!.value;

    const lib = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/libraries',
      cookies: { session: cookie },
      payload: { name: 'Notes' },
    });
    const libraryId = lib.json().id as string;
    const content = Buffer.from('Young’s modulus measures stiffness. '.repeat(30));

    const init = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/uploads',
      cookies: { session: cookie },
      payload: {
        libraryId,
        filename: 'elasticity.txt',
        mime: 'text/plain',
        sizeBytes: content.length,
        sha256: 'c'.repeat(64),
      },
    });
    expect(init.statusCode).toBe(200);
    const { documentId, storageKey, uploadUrl } = init.json();
    expect(uploadUrl).toContain('/v1/uploads/blob/');

    const put = await appCtx.app.inject({
      method: 'PUT',
      url: `/v1/uploads/blob/${encodeURIComponent(storageKey)}`,
      cookies: { session: cookie },
      headers: { 'content-type': 'text/plain' },
      payload: content,
    });
    expect(put.statusCode).toBe(204);

    const complete = await appCtx.app.inject({
      method: 'POST',
      url: `/v1/uploads/${documentId}/complete`,
      cookies: { session: cookie },
      payload: {},
    });
    expect(complete.statusCode).toBe(200);

    const { DocumentsRepository } = await import('../src/repositories/documents.repo');
    const { ChunksRepository } = await import('../src/repositories/chunks.repo');
    const { JobsRepository } = await import('../src/repositories/jobs.repo');
    const { runIngestJob } = await import('../src/services/ingest');
    const { FakeEmbeddingProvider, FakeOcrProvider } = await import('../src/providers/fakes');
    const { NoopScanner } = await import('../src/providers/scanner');
    const me = await appCtx.app.inject({ method: 'GET', url: '/v1/me', cookies: { session: cookie } });
    const ownerId = me.json().id as string;
    const jobs = JobsRepository.fromDb(ctx.db);
    const job = await jobs.claimNext('test-worker', 'ingest');
    expect(job).toBeTruthy();
    await runIngestJob(job!, {
      documents: DocumentsRepository.fromDb(ctx.db, ownerId),
      chunks: ChunksRepository.fromDb(ctx.db, ownerId),
      storage: appCtx.storage,
      scanner: new NoopScanner(),
      ocr: new FakeOcrProvider(),
      embedder: new FakeEmbeddingProvider(8),
      ocrLanguages: ['eng'],
    });

    const status = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/documents/${documentId}/status`,
      cookies: { session: cookie },
    });
    expect(status.json().status).toBe('ready');
  });

  it('rejects unauthenticated library access', async () => {
    const res = await appCtx.app.inject({ method: 'GET', url: '/v1/libraries' });
    expect(res.statusCode).toBe(401);
  });

  it('rejects invalid library create payloads via Zod', async () => {
    const signup = await signUp(appCtx.app, 'lib@test.com');
    const cookie = signup.cookies.find((c) => c.name === 'session')!.value;
    const res = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/libraries',
      cookies: { session: cookie },
      payload: { name: '', extra: true },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('hides another user’s documents', async () => {
    const a = await signUp(appCtx.app, 'tenant-a@test.com');
    const b = await signUp(appCtx.app, 'tenant-b@test.com');
    const cookieA = a.cookies.find((c) => c.name === 'session')!.value;
    const cookieB = b.cookies.find((c) => c.name === 'session')!.value;

    const lib = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/libraries',
      cookies: { session: cookieA },
      payload: { name: 'Private' },
    });
    const libraryId = lib.json().id as string;
    const init = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/uploads',
      cookies: { session: cookieA },
      payload: {
        libraryId,
        filename: 'secret.txt',
        mime: 'text/plain',
        sizeBytes: 12,
        sha256: 'd'.repeat(64),
      },
    });
    const documentId = init.json().documentId as string;

    const stolen = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/documents/${documentId}/status`,
      cookies: { session: cookieB },
    });
    expect(stolen.statusCode).toBe(404);
  });

  it('signs in with the cookie session and rejects a bad password', async () => {
    await signUp(appCtx.app, 'login@test.com');
    const bad = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/signin',
      payload: { email: 'login@test.com', password: 'wrongpass' },
    });
    expect(bad.statusCode).toBe(401);

    const ok = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/auth/signin',
      payload: { email: 'login@test.com', password: 'password1' },
    });
    expect(ok.statusCode).toBe(200);
    const cookie = ok.cookies.find((c) => c.name === 'session')?.value;
    const me = await appCtx.app.inject({
      method: 'GET',
      url: '/v1/me',
      cookies: { session: cookie! },
    });
    expect(me.json().email).toBe('login@test.com');
  });

  it('patches profile language via Zod-validated /me', async () => {
    const signup = await signUp(appCtx.app, 'patch@test.com');
    const cookie = signup.cookies.find((c) => c.name === 'session')!.value;
    const invalid = await appCtx.app.inject({
      method: 'PATCH',
      url: '/v1/me',
      cookies: { session: cookie },
      payload: { preferredLanguage: 'klingon' },
    });
    expect(invalid.statusCode).toBe(400);

    const patched = await appCtx.app.inject({
      method: 'PATCH',
      url: '/v1/me',
      cookies: { session: cookie },
      payload: { name: 'Patched', preferredLanguage: 'hi' },
    });
    expect(patched.statusCode).toBe(200);
    expect(patched.json().name).toBe('Patched');
    expect(patched.json().preferredLanguage).toBe('hi');
  });

  it('deletes a document so status lookups return 404', async () => {
    const signup = await signUp(appCtx.app, 'del@test.com');
    const cookie = signup.cookies.find((c) => c.name === 'session')!.value;
    const lib = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/libraries',
      cookies: { session: cookie },
      payload: { name: 'Temp' },
    });
    const libraryId = lib.json().id as string;
    const init = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/uploads',
      cookies: { session: cookie },
      payload: {
        libraryId,
        filename: 'soon-gone.txt',
        mime: 'text/plain',
        sizeBytes: 12,
        sha256: 'e'.repeat(64),
      },
    });
    const documentId = init.json().documentId as string;
    const removed = await appCtx.app.inject({
      method: 'DELETE',
      url: `/v1/documents/${documentId}`,
      cookies: { session: cookie },
    });
    expect(removed.statusCode).toBe(204);
    const status = await appCtx.app.inject({
      method: 'GET',
      url: `/v1/documents/${documentId}/status`,
      cookies: { session: cookie },
    });
    expect(status.statusCode).toBe(404);
  });

  it('validates chat body even though chat is not enabled', async () => {
    const signup = await signUp(appCtx.app, 'c@test.com');
    const cookie = signup.cookies.find((c) => c.name === 'session')!.value;
    const res = await appCtx.app.inject({
      method: 'POST',
      url: '/v1/chat',
      cookies: { session: cookie },
      payload: { question: 'hi' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });
});
