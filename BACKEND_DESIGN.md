
# Self Library: Backend Design (MongoDB edition)

Version 0.2 | Date: 2026-10-31 | Owner: solo developer

This file **replaces the database and backend parts of TRD.md** (which assumed Postgres + FastAPI). Everything else in PRD.md, SECURITY.md, PERFORMANCE_RELIABILITY.md and PROMPTS.md still applies. If something conflicts, this file wins for backend decisions. `schema.sql` is now only a field reference.

## 1. Decisions (fixed unless you change them)

| Area | Choice | Why (solo developer) |
|---|---|---|
| Database | **MongoDB Atlas** (vector search + text search built in) | Your choice. Supabase free pauses. One database for data, vectors and jobs |
| Language | **TypeScript (Node 20+)** everywhere | You already use Next/React. One language, shared types |
| API framework | **Fastify** + **Zod** validation | Fast, small, schema-first, good streaming (SSE) support |
| Mongo access | Official `mongodb` driver wrapped in a **tenant-scoped data layer** (see section 5) | MongoDB has no Row-Level Security, so isolation must be built in code |
| Auth | Maintained open-source auth library with MongoDB support (first choice **Better Auth**, alternative **Auth.js**); Google login + email OTP; sessions in **HttpOnly cookies** | Never hand-roll password or session crypto. The IDE must check current docs before wiring it |
| File storage | **Cloudflare R2** (S3 API) via pre-signed URLs | Cheap, no egress fees, generous free tier. Any S3-compatible store works |
| Background jobs | **Jobs collection in MongoDB** (leased jobs, retries) in a separate **worker** process | No Redis to run, pay for or have pause. Move to a queue later only if needed |
| Rate limiting | `rate-limiter-flexible` with Mongo store | Same reason: no extra service |
| AI answers | Claude API (main model for answers, small fast model for helpers) | Strong multilingual, follows grounding rules |
| Embeddings | Behind an `EmbeddingProvider` interface; a **hosted multilingual embedding API** by default (configurable model and dimension) | Local multilingual models are heavy for a small server. Dimension must match the vector index |
| OCR | `OcrProvider` interface: Tesseract (hin, mar, kan, eng) default, hosted vision model optional for handwriting | Start free, upgrade quality later |
| Deploy | **Docker** (api + worker). Prefer a small always-on VPS or a paid starter plan. Avoid free hosting that sleeps | You already hit the "keeps closing" problem once |
| Monitoring | Sentry + structured logs (pino) + uptime probe | See PERFORMANCE_RELIABILITY.md |

## 2. MongoDB Atlas: what to know before committing

Checked in MongoDB's docs (free-tier limits page):
- **M0 (free)**: 0.5 GB data+index storage, up to 500 connections, **100 read/write operations per second** (throttled beyond that).
- **Pause policy**: an idle free cluster is paused after a long period with zero connections (the docs page says 30 days; an older forum thread mentions 60). It can be resumed. This is far better than a one-week pause, and a running app or a daily health-check job counts as activity. Browsing in the Atlas UI may not count.
- The docs page I read did **not** state the number of Vector Search indexes allowed on M0. Verify in the Atlas dashboard and docs before relying on it.
- I could not confirm automatic backups on M0. Assume **none** and run your own `mongodump` (see section 11).

Consequences for design:
1. **Storage is the first wall.** A chunk holds text plus a vector. At 1024 dimensions a float32 vector alone is about 4 KB. Use a **smaller embedding dimension (for example 384 to 768)** or a quantized index, keep chunks about 500 tokens, and measure real size after ingesting 10 sample PDFs. Plan to move to a paid Atlas tier when real users arrive.
2. **100 ops/sec** is plenty for early users, but write in batches (bulk insert chunks) and never do per-chunk round trips.
3. Keep the data layer abstract (repositories) so a tier change or provider change does not touch routes.

## 3. Architecture

```
 Next.js web (existing)  --HTTPS-->  API (Fastify)  ---> MongoDB Atlas (data, vectors, jobs, sessions)
                                      |   |  \
                       pre-signed URL |   |   \--> Claude API (answers, tests, notes, grading)
                                      v   |
                              Cloudflare R2 (files, exports)
                                          |
                                       Worker (separate process)
                                  claims jobs from MongoDB:
                                  validate -> (scan) -> extract/OCR -> clean -> chunk -> embed -> save -> ready
```

- `web` and `api` live on one registrable domain (for example `app.selflibrary.com` and `api.selflibrary.com`) so cookies work. Alternatively proxy `/api/*` through Next rewrites. Pick one and document it.
- API and worker are the same codebase, two entry points, so they share types and the data layer.

## 4. Data model (collections)

All user-owned documents carry `ownerId` (ObjectId). Dates are UTC. Use `_id` as ObjectId. **All timestamps and ids are set by the server.**

| Collection | Key fields | Indexes |
|---|---|---|
| `users` (auth library may own this) | email, name, preferredLanguage (`hinglish` default), plan (`free`/`pro`), isMinor, guardianConsentAt, createdAt | unique email |
| `libraries` | ownerId, name, description, createdAt | (ownerId, createdAt) |
| `documents` | ownerId, libraryId, filename, mime, sizeBytes, storageKey (random), sha256, status (`uploaded`,`scanning`,`processing`,`ready`,`failed`,`rejected`), errorCode, pageCount, detectedLanguage, createdAt, updatedAt | (ownerId, libraryId), unique (libraryId, sha256) |
| `chunks` | ownerId, libraryId, documentId, chunkIndex, page, heading, text, tokenCount, language, embedding[], embeddingModel | (documentId, chunkIndex) unique; **Vector Search index** on `embedding` with filter fields `ownerId`, `libraryId`, `documentId`; **Atlas Search text index** on `text` (+ same filter fields) |
| `conversations` | ownerId, libraryId, title, mode (`strict`/`extended`), createdAt | (ownerId, createdAt desc) |
| `messages` | ownerId, conversationId, role, content, language, citations[{chunkId, documentId, page, snippet}], grounded (bool), feedback, createdAt | (conversationId, createdAt) |
| `tests` | ownerId, libraryId, title, language, difficulty, timeLimitSeconds, questions[] (embedded, max 50: type, question, options, correctIndex, answer, rubric, explanation, topic, sourceChunkIds), createdAt | (ownerId, createdAt desc) |
| `testAttempts` | ownerId, testId, startedAt, submittedAt, score, maxScore, answers[] (embedded: questionId, response, chosenIndex, score, feedback) | (ownerId, testId) |
| `generatedNotes` | ownerId, libraryId, kind, language, title, contentMd, exportKey, createdAt | (ownerId, libraryId) |
| `jobs` | type, payload, status (`queued`,`running`,`done`,`failed`,`dead`), attempts, maxAttempts, runAfter, leaseUntil, lastError (short), ownerId, createdAt | (status, runAfter), TTL on finished jobs (for example 14 days) |
| `usageEvents` | ownerId, kind, inputTokens, outputTokens, ocrPages, costMicroUsd, createdAt | (ownerId, createdAt), TTL 180 days |
| `auditLogs` | ownerId, action (login, delete_file, export, delete_account), ip hash, userAgent, createdAt | (ownerId, createdAt), TTL 1 year |

Rules: never store raw uploaded file bytes in MongoDB (R2 only). Embedding model name stored per chunk so a model change can be migrated.

## 5. Tenant isolation without RLS (most important section)

MongoDB cannot enforce "this row belongs to this user" in the database. So:

1. **No route handler touches a collection directly.** All access goes through `repositories/` that take a `ctx` containing `ownerId` and automatically add `{ ownerId }` to every filter (find, update, delete, aggregate, `$vectorSearch` filter, `$search` filter).
2. The raw `db` object is only importable inside `repositories/` (enforce with an ESLint `no-restricted-imports` rule).
3. IDs from the client are always combined with `ownerId`. "Not found" and "not yours" return the same 404.
4. Zod schemas are `.strict()`. Request bodies are **never** passed straight into a Mongo filter or update (blocks NoSQL operator injection such as `{ "$ne": null }`). Strip keys starting with `$` or containing `.`.
5. **Automated cross-tenant test suite**: create users A and B, then try every endpoint with A's token on B's ids (documents, chunks, tests, attempts, notes, conversations, exports, jobs, search). All must return 404/403 and return no data. This runs in CI and blocks release.

## 6. Authentication and sessions

- Google login and email OTP (6 digits, 10-minute expiry, 5 attempts, rate limited, hashed at rest).
- Session in an `HttpOnly; Secure; SameSite=Lax` cookie, rotated on login, short idle timeout with refresh, "log out everywhere".
- CSRF protection for state-changing requests (SameSite plus an anti-CSRF token or origin check).
- JWTs (if the library issues them) are short-lived (about 15 minutes) and never stored in `localStorage`.
- Account actions need a fresh session: delete account, export data.
- Auth events go to `auditLogs`. Repeated 401s trigger the "session expired" UI state in the frontend.

## 7. API (v1)

All routes under `/v1`, JSON, Zod-validated, rate limited, versioned. Streaming answers use **SSE**.

| Method | Path | Purpose |
|---|---|---|
| GET/POST | /libraries | list, create |
| PATCH/DELETE | /libraries/:id | rename, delete (cascades files, chunks, chats) |
| POST | /uploads | validate metadata, return pre-signed PUT URL, create `documents` row (`uploaded`) |
| POST | /uploads/:id/complete | verify object exists and size, enqueue ingest job |
| GET | /documents?libraryId= | list with status and progress |
| GET | /documents/:id/status | status (polled or SSE) |
| POST | /documents/:id/retry | re-run a failed ingest |
| DELETE | /documents/:id | delete file in R2, chunks, derived data |
| POST | /chat | body: libraryId, optional documentIds, conversationId, question, mode, answerLanguage, style. Returns SSE stream with citations |
| GET | /conversations, /conversations/:id | history |
| POST | /tests | generate (async job if over 10 s), GET /tests/:id |
| POST | /tests/:id/attempts, PATCH /attempts/:id, POST /attempts/:id/submit | take and grade |
| POST | /notes | generate notes (async), GET /notes/:id, GET /notes/:id/export?format=pdf|docx |
| GET | /me, PATCH /me | profile, language |
| GET | /me/export | download my data (async job, signed link) |
| DELETE | /me | delete account and all data |
| GET | /healthz, /readyz | probes |

Errors always use one shape: `{ "error": { "code": "...", "message": "friendly, no internals", "requestId": "..." } }` with stable `code`s the frontend maps to UI states (see STATES_UI_PROMPT.md).

## 8. Ingestion pipeline (worker)

1. `POST /uploads`: check plan limits (file count, size, pages unknown yet), MIME allowlist, filename sanitised, generate random `storageKey`, return pre-signed PUT URL with content-length condition and short expiry.
2. Browser uploads directly to R2. `POST /uploads/:id/complete` verifies the object (size, exists), then inserts a job.
3. Worker claims a job atomically (`findOneAndUpdate` with `leaseUntil`; heartbeat extends the lease; expired leases are re-queued).
4. Steps, with status updates after each: **validate** (magic bytes vs declared MIME, page and size limits, zip-bomb guard) → **scan** (ClamAV when `CLAMAV_ENABLED=true`, otherwise skip but keep sandboxing) → **extract** (PDF text layer, PPTX slides and notes, DOCX, TXT/MD; images and scanned pages go to OCR) → **clean** (NFC normalise, remove repeated headers and footers) → **chunk** (by heading/page/slide, about 400 to 700 tokens, 10 to 15% overlap, tables kept whole) → **embed** (batched) → **bulk insert chunks** → mark `ready`.
5. Retries with backoff (3 attempts), then `failed` with a plain `errorCode` (`TOO_LARGE`, `UNSUPPORTED`, `UNREADABLE_SCAN`, `UNSAFE_FILE`, `EMBED_FAILED`...). Idempotent: re-running a job first deletes chunks for that document.
6. Parsing runs with timeouts and memory limits (child process or worker thread), never in the API process.

## 9. Chat (RAG) flow, grounded answers only

```
question -> detect language -> (rewrite follow-up into standalone query)
 -> embed query
 -> $vectorSearch (filter ownerId + libraryId [+ documentIds]) top 30
 -> $search text (same filters) top 30
 -> merge with Reciprocal Rank Fusion in code -> rerank -> top 6 to 8 chunks
 -> relevance gate: best score below threshold -> NOT-IN-NOTES response (no LLM call)
 -> Claude call with the strict prompt from PROMPTS.md (notes inside <notes> tags, treated as data)
 -> stream tokens over SSE
 -> post-check: every [S#] citation maps to a retrieved chunk; strip unsupported claims
 -> save messages (citations, grounded flag), write usageEvents
```

- Strict mode is default. Extended mode only when the user switches it on, and outside-notes parts are labelled.
- Temperature 0 to 0.2, capped output tokens, per-user daily quotas checked **before** any paid call.
- Conversation history sent to the model is trimmed and never includes other users' data.

## 10. Tests and notes generation

- Select chunks by scope; call the model with the JSON-schema prompt; **validate** with Zod (exactly one correct option, no duplicates, `sourceChunkIds` present); run a verifier pass for MCQs using the fast model; drop failures; store embedded in `tests`.
- Objective questions are graded in code. Short and long answers are graded by the model against the model answer and rubric.
- Notes: map-reduce over chunks, final Markdown in the requested language, export to PDF and DOCX with Indic fonts (Noto Sans Devanagari, Kannada) via a headless renderer in the worker.
- Anything slower than about 10 s runs as a job and the frontend polls or listens on SSE.

## 11. Security controls (loopholes to close)

| Loophole | Control |
|---|---|
| User A reads user B's data | Section 5: scoped repositories, same 404, cross-tenant CI test |
| NoSQL injection | Strict Zod schemas, never pass raw body into queries, strip `$` and dotted keys, `mongo-sanitize` style guard, no `$where` or server-side JS |
| Malicious or huge files | Allowlist, magic-byte check, size and page limits, decompression ratio guard, sandboxed parsing with timeouts, optional ClamAV, random storage keys, files served only through short-lived signed URLs with `Content-Disposition: attachment` |
| Prompt injection from notes | Notes wrapped as data, model has no tools/secrets/network, citations validated, adversarial eval cases in CI |
| Cost abuse and DoS | Rate limits per IP and per user, plan quotas checked before paid calls, max tokens, max concurrent jobs per user, body size limits, CAPTCHA on signup (Cloudflare Turnstile), kill switch env flag |
| Account takeover | OTP limits, session rotation, secure cookies, audit logs, new-device notice later |
| XSS / injection in output | Sanitise rendered Markdown, strict CSP on the web app, escape filenames, never trust the filename |
| Secret leakage | Secrets only in environment/secret manager, gitleaks in CI, `.env` ignored, separate keys per environment |
| Data exposure in logs | Log ids and metadata only. **Never log notes, questions, answers or tokens.** Redact `authorization` and cookies |
| CORS / CSRF misuse | CORS allowlist of the real web origin only, credentials only for that origin, CSRF protection |
| Weak transport | HTTPS only, HSTS, secure headers (`@fastify/helmet`) |
| Mongo misconfiguration | Dedicated DB user with least privilege (read/write on one database only), Atlas IP allowlist, TLS, no admin user in the app |
| Dependency attacks | Lockfile, `npm audit` and Dependabot, minimal dependencies |
| Deletion promises | Delete file removes R2 object, chunks, derived notes and cached answers; delete account removes everything; verified by tests |
| Data loss | Daily `mongodump` to R2 (encrypted), restore drill monthly; M0 has no confirmed backups |
| Abusive minors/privacy law | `isMinor` and consent flow per DPDP Act 2023 (confirm with a lawyer) |

## 12. Limits and quotas (free plan, configurable by env)

20 MB per file, 100 pages per file, 10 files per library, 3 libraries, 30 questions per day, 5 mock tests per month, 50 OCR pages per month. Quotas live in one `plans.ts` file and are enforced in one middleware plus the services that spend money.

## 13. Reliability and observability

- Health endpoints, timeouts on every outbound call, retry with backoff and circuit breaker around Claude, embeddings and R2.
- Graceful degradation: if the LLM is down, users can still browse files and old answers.
- Graceful shutdown: workers finish or release leased jobs on SIGTERM.
- `pino` structured logs with request ids, Sentry for errors, simple metrics (queue depth, job duration, LLM latency, cost per user), alerts on failed-job rate and daily spend.
- A scheduled self-check hits the database daily (also keeps a free Atlas cluster active).

## 14. Environment variables (names only)

`NODE_ENV`, `PORT`, `APP_ORIGIN`, `API_ORIGIN`, `COOKIE_DOMAIN`, `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `SIGNED_URL_TTL_SECONDS`, `ANTHROPIC_API_KEY`, `LLM_MODEL_CHAT`, `LLM_MODEL_FAST`, `EMBEDDING_PROVIDER`, `EMBEDDING_MODEL`, `EMBEDDING_DIM`, `EMBEDDING_API_KEY`, `OCR_PROVIDER`, `OCR_LANGS`, `CLAMAV_ENABLED`, `CLAMAV_HOST`, `RELEVANCE_MIN_SCORE`, `MAX_FILE_MB`, `MAX_PAGES_PER_FILE`, quota variables, `SENTRY_DSN`, `TURNSTILE_SECRET`, `KILL_SWITCH_AI`. Provide `.env.example` with no real secrets.

## 15. Repository layout

```
self-library/
  apps/
    web/                 existing Next.js app
    api/
      src/
        server.ts        Fastify bootstrap, plugins (helmet, cors, rate limit, auth)
        routes/          one file per resource (libraries, uploads, documents, chat, tests, notes, me)
        services/        business logic (ingest, retrieval, chat, tests, notes, quota)
        repositories/    ONLY place that touches Mongo (tenant-scoped)
        providers/       llm.ts, embeddings.ts, ocr.ts, storage.ts (interfaces + implementations)
        jobs/            job types and handlers
        schemas/         Zod schemas (shared with web via packages/shared)
        lib/             errors, logger, ids, sanitize
        worker.ts        worker entry point
      test/              unit, integration, cross-tenant, eval
  packages/
    shared/              Zod schemas and TypeScript types used by web and api
    prompts/             PROMPTS.md content as versioned templates
  docker-compose.yml     api, worker, (mongo for local dev), minio for local storage
  .env.example
  docs/                  PRD, TRD, SECURITY, PERFORMANCE_RELIABILITY, PROMPTS, BACKEND_DESIGN, DESIGN
```

## 16. Build order

| Phase | Scope | Done when |
|---|---|---|
| 0. Skeleton | monorepo, Fastify, config, logger, error shape, health, Mongo connection, scoped repository base, Docker | `/healthz` works, one repository test passes |
| 1. Auth | Google + email OTP, sessions, `/me`, audit log, rate limits | login/logout/session expiry work from the Next app, cross-tenant harness exists |
| 2. Libraries and uploads | libraries CRUD, pre-signed upload, jobs collection and worker loop, validation | file goes uploaded → processing → ready on a sample PDF |
| 3. Ingestion | extract (PDF/PPTX/DOCX/TXT), OCR, chunk, embed, bulk insert, vector and text indexes | 50-page PDF becomes searchable, status updates stream to UI |
| 4. Chat | retrieval, gate, grounded answer, SSE, citations, history, quotas | answerable question cites sources; out-of-scope question says "not in notes" |
| 5. Tests and notes | generation, validation, grading, export | 10-question MCQ test works end to end; notes export to PDF |
| 6. Hardening | full security checklist, evals, load test, backups, monitoring, delete flows | all items in section 11 verified, restore drill done |
| 7. Billing and extras | plans, payments, more languages | after launch |

## 17. Assumptions to confirm

1. Hosting: one small always-on server with Docker (or a paid starter plan), not a free tier that sleeps.
2. Atlas: start on M0 for development, move to a paid tier before real users.
3. Embedding provider and model: chosen at build time; dimension set in env and in the vector index.
4. Email sending provider for OTP (Resend, Brevo, SES) chosen by you.
5. Payments (Razorpay, Stripe) come later.
