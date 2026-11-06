# Architectural and Engineering Decisions

This file tracks significant decisions made during development, one line per decision and its rationale, as required by `BACKEND_PROMPT_UPDATED.md`.

| Date | Decision | Choice | Rationale |
|---|---|---|---|
| 2026-10-31 | Primary Database | MongoDB Atlas (M0 dev, paid tier on launch) | Vector search + text search built in, no pause issues like Supabase free tier, single data store. |
| 2026-10-31 | Backend Runtime | TypeScript on Node 20+ | Shared types and schemas with React web client, single language across codebase. |
| 2026-10-31 | API Framework | Fastify + Zod | Schema-first validation, high throughput, native SSE streaming support. |
| 2026-10-31 | Tenant Isolation | Code-enforced Scoped Repository (`ctx.ownerId`) | MongoDB lacks native RLS; isolation must be enforced on every filter, update, delete, and aggregation. |
| 2026-10-31 | Object Storage | Cloudflare R2 (S3 API) via pre-signed URLs | Zero egress fees, generous free tier, direct browser upload prevents server memory bottlenecks. |
| 2026-10-31 | Background Jobs | Leased jobs in MongoDB `jobs` collection | No Redis or separate broker needed for early stage; reliable lease and retry mechanism. |
| 2026-10-31 | Monorepo Structure | `apps/web`, `apps/api`, `packages/shared`, `packages/prompts` | Modular architecture with strict boundaries, shared schemas and AI prompts. |
| 2026-11-06 | Plugin Encapsulation | `fastify-plugin` for `authPlugin` & `errorHandler` | Ensures authenticate decorator and unified error payload apply across sibling and child route plugins. |
| 2026-11-06 | NoSQL Sanitization | Preserve `Date`, `ObjectId`, BSON types | Prevents `sanitize()` from dismantling ObjectId instances into plain objects during scoped queries. |
| 2026-11-06 | Multi-device Revocation | User `tokenVersion` counter | Allows instant "logout everywhere" invalidation without distributed token blacklists. |
| 2026-11-06 | OTP Security | 6-digit numeric, bcrypt hashed at rest, 10m TTL | Prevents plaintext leakage if DB compromised; 5 attempts max blocks brute-forcing. |
| 2026-11-06 | Audit Privacy | SHA-256 IP hashing with truncated digest | DPDP/GDPR compliant audit trail without logging raw personal IP addresses. |
| 2026-11-06 | Two-Stage Deletion | Immediate tombstone (`status: 'deleted'`) + background R2/chunk cleanup | Ensures instant exclusion from search/chat while allowing physical cleanup to retry safely. |
| 2026-11-06 | Scoped Deletion Boundaries | Dependency-scoped cleanup targeting documentId only | Partial deletion failures can retry without corrupting or deleting unrelated documents. |
| 2026-11-06 | Document Extraction & Cleaning | Format-specific parsers + Unicode NFC normalization | Validates magic bytes, extracts text/slides/notes, normalizes Unicode, strips repetitive header/footer noise. |
| 2026-11-06 | Structure-Aware Chunking | 400-700 tokens, 10-15% overlap, tables preserved whole | Balances context preservation for RAG citations with token economy and embedding model limits. |
| 2026-11-06 | Hybrid Retrieval Adapter | Atlas `$vectorSearch` + `$search` with local fallback | Strict pre-filters on `ownerId`, `libraryId`, `documentId` prevent tenant leakage; local fallback enables zero-cost testing. |
| 2026-11-06 | Atlas M0 Storage Budget | 768-dim embeddings ~491 KB / 50-page doc | Measured 84 chunks / 50-page document; comfortably holds ~1,067 full documents on Atlas M0 512 MB free tier. |
| 2026-11-06 | Safe Mongo Operator Sanitization | Allow safe query operators (`$ne`, `$in`, `$regex`), strip `$where`/dots | Blocks NoSQL injection while enabling internal repository scoping operators. |
| 2026-11-06 | Reciprocal Rank Fusion (RRF) | $RRF(d) = \sum \frac{1}{60 + rank(d)}$ | Merges dense vector and sparse keyword search without vendor-specific scoring calibration. |
| 2026-11-06 | Strict Relevance Gate | Short-circuit if max similarity < 0.25 | Returns "not in notes" response with 0 LLM token expenditure on out-of-scope questions. |
| 2026-11-06 | Prompt Injection Isolation | Notes framed strictly as DATA in `<notes>` tags | Prevents malicious user documents from overriding LLM system instructions or leaking prompts. |
| 2026-11-06 | Post-Generation Citation Audit | Strict verification of `[S#]` tags against retrieved set | Ensures every cited snippet maps directly to an authenticated source chunk. |
| 2026-11-06 | Chat SSE Event Protocol | Standardized SSE payloads (`token`, `done`, `error`) | Native streaming without third-party frameworks, compatible with standard EventSource / fetch stream readers. |
| 2026-11-06 | MCQ Verifier Pass | Two-step generation + validation pass | Fast model verifies each MCQ has exactly one supported answer before questions are persisted. |
| 2026-11-06 | Anti-Cheating Question Scrubbing | Strip answer keys from `GET /tests/:id` | Correct answers, model answers, and rubrics are hidden until an attempt is submitted. |
| 2026-11-06 | Dual Grading Architecture | In-code comparison for MCQs + LLM for subjective | Fast, free, deterministic scoring for objective questions; rubric-based evaluation for short/long answers. |
| 2026-11-06 | Headless Indic Document Export | Native PDF and DOCX generators with UTF-8 | Supports Devanagari and Kannada scripts without headless browser or external service dependencies. |
| 2026-11-06 | Cascading Account Deletion | `DELETE /v1/me` cascades across all 11 collections | Guarantees complete data removal across database and object storage upon account closure. |
| 2026-11-06 | Data Portability Package | `GET /v1/me/export` generates structured JSON archive | Provides full DPDP/GDPR data portability via pre-signed, expiring download URLs. |
| 2026-11-06 | Multi-Language Security Eval Set | 8 CI test cases across En, Hi, Kn, Hinglish | Verifies grounded citations, zero-cost relevance gate refusals, and prompt injection resistance. |
| 2026-11-06 | Database Backup & Restore Runbook | Compressed JSON dumps to R2 with monthly drill | Protects against Atlas M0 pause/data loss; verified by `scripts/backup-db.mjs` and `scripts/restore-db.mjs`. |
