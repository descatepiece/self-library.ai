# Self Library: Backend Build Prompt (for your IDE AI)

Setup before pasting: create the repo layout, put these files in `docs/`: `BACKEND_DESIGN.md`, `PRD.md`, `SECURITY.md`, `PERFORMANCE_RELIABILITY.md`, `PROMPTS.md`, `DESIGN.md`, `STATES_UI_PROMPT.md`. Your existing Next.js app goes in `apps/web`. Then paste everything below the line. For best results run it **one phase at a time** (say "do Phase 0", review, then "do Phase 1").

---

## ROLE

You are a senior backend engineer and security-minded architect. Build the backend for **Self Library**, an AI study app where students upload their own notes (PDF, PPTX, DOCX, TXT/MD, images), ask questions in any language (Hinglish first), take mock tests and generate clean notes, with answers coming **only from the user's own notes**. I am a solo developer; keep things simple, boring and reliable.

## SOURCE OF TRUTH

Read these first, in `docs/`: `BACKEND_DESIGN.md` (architecture, data model, API, security, build phases), `PRD.md` (product rules), `SECURITY.md`, `PERFORMANCE_RELIABILITY.md`, `PROMPTS.md` (AI prompts). **BACKEND_DESIGN.md wins** over the older TRD and `schema.sql` where they conflict (we use MongoDB, TypeScript and Fastify, not Postgres and FastAPI). If you must deviate from the design, say why and ask before doing it.

## FIXED STACK

Use the existing stack unless a documented blocker is found: TypeScript (Node 20+), Fastify, Zod (`.strict()` schemas), official `mongodb` driver on **MongoDB Atlas** (Vector Search + Atlas Search), Cloudflare R2 via S3 API (pre-signed URLs), jobs in a MongoDB `jobs` collection processed by a separate worker, `rate-limiter-flexible` (Mongo store), Claude API through an `LlmProvider` interface, `EmbeddingProvider`, `OcrProvider`, and `StorageProvider` interfaces, `pino` logs, Sentry, Vitest for tests, ESLint + Prettier, Docker. Auth: a maintained open-source library with MongoDB support (first choice **Better Auth**, alternative **Auth.js**); before wiring it, **check its current official docs with web search** and tell me the version and approach you chose. **Never hand-roll password, OTP, session or token crypto.** Any new dependency must be justified in one line and be actively maintained. Keep provider-specific code behind adapters; do not scatter Atlas, R2, or AI-vendor calls throughout business logic.

## NON-NEGOTIABLE RULES

1. **Tenant isolation.** MongoDB has no RLS. Only `repositories/` may import the raw `db`; enforce with an ESLint `no-restricted-imports` rule. Every repository function receives `ctx.ownerId` and injects it into every filter, update, delete, aggregate, `$vectorSearch` filter and `$search` filter. "Not found" and "not yours" both return 404.
2. **No NoSQL injection.** Zod `.strict()` on every body, query and param. Never pass request data directly into a Mongo filter or update. Reject keys beginning with `$` or containing `.`. No `$where` or server-side JS.
3. **Grounded answers only.** Retrieval by hybrid search (vector + text, Reciprocal Rank Fusion), relevance gate (below threshold = "not in your notes" without calling the LLM), strict prompt from `PROMPTS.md`, citations validated against retrieved chunks. Notes are untrusted data (prompt-injection safe). The LLM gets no tools, no secrets and no network.
4. **Never log note content, questions, answers, tokens, cookies or secrets.** Log ids and metadata only. Redact `authorization` and cookie headers.
5. **Quotas and rate limits before any paid call** (LLM, embeddings, OCR). Per-IP and per-user limits, per-plan quotas in one `plans.ts`, hard token caps, max concurrent jobs per user, kill-switch env flag.
6. **Uploads are hostile.** Allowlist MIME, magic-byte check, size/page/decompression limits, random storage keys, direct-to-R2 pre-signed uploads with content-length condition and short expiry, parsing in a worker with timeouts and memory limits (never in the API process), optional ClamAV behind `CLAMAV_ENABLED`. Files are served only via short-lived signed URLs with `Content-Disposition: attachment`.
7. **Secrets** only via environment variables; ship `.env.example` without real values; `.env` is git-ignored; add gitleaks to CI.
8. **One error shape**: `{ "error": { "code", "message", "requestId" } }`, friendly messages, no stack traces or internals. Stable `code`s the frontend maps to UI states (see `STATES_UI_PROMPT.md`).
9. **Sessions** in HttpOnly + Secure + SameSite cookies, CSRF protection, CORS allowlist of the real web origin only, `@fastify/helmet` headers, HTTPS/HSTS in production.
10. **Idempotent jobs** with leases, heartbeats, retries with backoff (3 attempts), dead state, and clear plain error codes (`TOO_LARGE`, `UNSUPPORTED`, `UNREADABLE_SCAN`, `UNSAFE_FILE`, `EMBED_FAILED`).
11. **Deletion is real and retryable**: deleting a file removes the R2 object, chunks/embeddings, extracted text, dependent generated notes/quizzes/tests, relevant cached data and pending jobs. A tombstoned document is excluded from retrieval immediately, even if cleanup retries. Account deletion removes all user-owned data. Cover partial failures and retries with integration tests.
12. **Multilingual from day one**: UTF-8, Unicode NFC normalisation on ingest, language detection per document and per question, answers in the requested language (Hinglish = Roman-script Hindi mixed with English), Devanagari and Kannada safe PDF export.
13. **Free-first, not free-at-any-cost.** Start with free tiers wherever practical and avoid paid infrastructure during development. Do not claim that Claude, embedding, OCR, hosting, email, monitoring, or storage usage is unlimited or guaranteed free. Before enabling any service that may incur charges, document its free allowance, limits, likely overage risks, and ask me before committing to a paid plan. Enforce quotas and a kill switch before paid API calls. Treat Atlas M0 limits as configurable/current-plan assumptions; verify official current limits and report them, rather than hard-coding an outdated promise. Use bulk inserts, batched embeddings, configurable embedding dimension (`EMBEDDING_DIM`), and report measured storage per ingested 50-page PDF after Phase 3.
14. **Strict per-user and per-scope retrieval.** Every document, chunk, embedding, conversation, message, generated note, quiz/test, attempt, export and job must be linked to its owner and relevant source document/library where applicable. A chat request may search only the authenticated user's selected `documentIds` or `libraryId`; validate ownership of every requested ID before retrieval. Apply owner and scope filters inside both vector and text search, not only after retrieval. Never mix chunks across users or across documents outside the selected scope. Add tests for two users and for two documents belonging to the same user.
15. **Complete, retryable deletion.** Deleting a document must remove its original R2 object, chunks/embeddings, extracted text, derived notes, quizzes/tests and other generated artifacts that depend on that document, plus related cached results and pending/leased ingest jobs. Preserve artifacts that depend on other documents unless their dependency rules say they must also be removed. Deleting a library cascades to all of its documents and dependent data. Deleting an account removes all user-owned data and files. Implement deletion as an idempotent, auditable workflow with tombstone/deletion status, retries for partial failures, and a way to verify completion; ensure a deleted/tombstoned document is immediately excluded from search and chat even while physical cleanup retries. Do not claim immediate removal from provider backups or third-party logs; document their retention policies and limits.
16. **Future migration without a rewrite.** Keep business logic independent of vendor-specific SDKs. Use explicit repository interfaces for data access and provider interfaces/adapters for object storage, embeddings, OCR and LLM. Keep Atlas Vector Search/Atlas Search query code isolated in the retrieval adapter and document the migration boundary. Add contract tests for adapters and a migration guide. This should reduce migration effort, not promise zero-effort migration: switching database engines or vector-search implementations may require adapter work, index recreation and data migration.

## PHASES (stop after each phase and report; I will say "next")

**Phase 0 Skeleton.** Monorepo (`apps/web` existing, `apps/api`, `packages/shared`, `packages/prompts`), Fastify bootstrap, config loader with Zod-validated env, pino logger with redaction, error shape and handler, request ids, `/healthz` and `/readyz`, Mongo connection with indexes bootstrap script, base scoped repository with a unit test, Docker + docker-compose (api, worker, local mongo, local S3 (minio)), ESLint rules, Vitest, CI workflow (lint, test, audit, gitleaks).
*Done when:* `docker compose up` runs, `/healthz` returns ok, lint blocks raw `db` imports outside repositories.

**Phase 1 Auth.** Google + email OTP via the chosen library, cookie sessions, `/me` (GET, PATCH), logout and logout-everywhere, audit log, OTP and login rate limits, Turnstile hook for signup, CSRF, session-expiry behaviour that the frontend can detect (401 with code `SESSION_EXPIRED`). Build the **cross-tenant test harness** now (two users, helper to call every endpoint as A against B's ids).
*Done when:* login works from `apps/web`, and the harness runs in CI.

**Phase 2 Libraries and uploads.** Libraries CRUD, `/uploads` (plan limit checks, pre-signed PUT), `/uploads/:id/complete`, `jobs` collection and worker loop with leasing, `documents` status updates, `/documents` list and status, retry, delete. Add a centralized, idempotent deletion service that immediately tombstones a document, excludes it from retrieval, then retries deletion of the R2 object, chunks/embeddings, extracted text, dependent generated notes/quizzes/tests, cached results and pending jobs. Validate owner and dependency scope before every deletion. Keep storage operations behind `StorageProvider`.
*Done when:* a PDF goes uploaded → processing → ready (stub pipeline); deleting it hides it from search/chat immediately and eventually removes its R2 object and all dependent data; simulated partial failures retry safely without deleting unrelated documents' data.

**Phase 3 Ingestion.** Extraction (PDF text layer, PPTX slides and notes, DOCX, TXT/MD), OCR provider (Tesseract hin/mar/kan/eng default, hosted option behind interface), cleaning, structure-aware chunking (400 to 700 tokens, 10 to 15% overlap, tables whole), batched embeddings, bulk insert, create Vector Search and Atlas Search indexes (filter fields `ownerId`, `libraryId`, `documentId`), progress updates. Measure actual storage per document and check current free-tier limits before recommending settings.
*Done when:* a 50-page PDF and a scanned image become searchable; storage per PDF is reported; failures show clear error codes; tests prove user and selected-document/library scoping.

**Phase 4 Chat.** Retrieval + gate + grounded generation + SSE streaming + citations + history + quotas, query rewrite for follow-ups, language detection, Strict/Extended modes, "not in notes" response shape (`grounded: false`, suggested files/topics). Search only within the authenticated user's explicitly selected document(s) or library; reject invalid, deleted, processing, or non-owned IDs before calling any AI provider.
*Done when:* an in-notes question streams an answer with citations; an out-of-scope question returns the not-in-notes response; an injection string inside a note does not change behaviour; tests prove no cross-user or out-of-scope document retrieval.

**Phase 5 Tests and notes.** Test generation with JSON-schema output, Zod validation, MCQ verifier pass, attempts and grading (objective in code, subjective by model with rubric), notes generation (map-reduce), PDF and DOCX export in the worker, async job pattern for anything over about 10 s.
*Done when:* a 10-question test is generated, taken, graded and reviewed; notes export to a readable PDF with Hindi and Kannada text.

**Phase 6 Hardening.** Walk the full security table in `BACKEND_DESIGN.md` section 11, build an **eval set** (in-scope, out-of-scope, injection; per launch language) that runs in CI, load test (k6) against the SLOs, daily `mongodump` job to R2 with a restore script and documented drill, delete-account and data-export flows, monitoring and alerts, runbook.
*Done when:* every row of section 11 is verified or listed as an accepted risk.

## QUALITY BAR

- Strict TypeScript, no `any` without a comment, small functions, clear names, comments only for the "why".
- Every route has: Zod schema, auth check, quota/rate limit, scoped repository call, tests (happy path, validation error, cross-tenant).
- Shared Zod schemas and types live in `packages/shared` and are used by both `apps/api` and `apps/web`.
- Integration tests use a real MongoDB (testcontainers or the compose service), not mocks, for repository and search code.
- Providers (LLM, embeddings, OCR, storage) are interfaces with fake implementations for tests, so tests never spend money. Keep database/retrieval-specific logic behind repository and retrieval interfaces; document which features are Atlas-specific.
- Free-first does not mean silently switching on a paid plan. If a free limit is reached, fail gracefully with a clear UI-safe error or ask for approval before upgrading; never create unexpected charges.
- Deletion tests must cover every dependent artifact, cache, queued/running job, partial provider failure, retry, and preservation of unrelated documents.
- Maintain a data-dependency map so generated notes/tests are deleted only when they depend on the deleted document; do not delete unrelated user content.

## HOW TO WORK

1. At the start of each phase post a short plan (files, decisions, open questions). If something is genuinely ambiguous or affects cost, security or data, **ask me before building it**. Otherwise proceed.
2. Run lint, type-check and tests after each step. Run the app and call the endpoints for real (curl or a script), do not just reason about it.
3. At the end of each phase report: what was built, how to run and test it, test results, any deviation from `BACKEND_DESIGN.md`, security notes, and what you did **not** do.
4. Keep a `docs/DECISIONS.md` with one line per significant decision and its reason.
5. When you finish Phase 1 and Phase 6, do a security self-review against `SECURITY.md` and `BACKEND_DESIGN.md` section 11 and list any gap honestly.

## DO NOT

- Do not touch Mongo outside `repositories/`.
- Do not store files in MongoDB, tokens in `localStorage`, or secrets in git.
- Do not return raw errors, stack traces or other users' data in any response.
- Do not call paid APIs without quota checks, and do not spend money in tests.
- Do not assume any free tier is permanent, unlimited, always-on, or suitable for production without verifying current official limits.
- Do not allow a chat query to retrieve outside the user's selected document/library scope.
- Do not report deletion complete until cleanup is verified; while retrying, tombstone the item so it cannot be retrieved.
- Do not scatter vendor-specific database, vector-search or storage calls through routes/services; keep them behind adapters.
- Do not add Redis, Kubernetes, microservices or message brokers. Do not add a library without a one-line justification.
- Do not change `apps/web` UI or styling (colours and layout follow `DESIGN.md`); only add the API client and auth wiring it needs.
- Do not skip a phase's "Done when" checks, and do not start the next phase without my "next".
