# Self Library: Performance, Reliability and Trust

Version 0.1 | Date: 2026-10-29

Goal: **fast, always available, and trusted.** Targets below are for MVP and tighten later.

## 1. Service Level Objectives (SLOs)

| Metric | Target |
|---|---|
| Availability (monthly) | 99.5% at MVP, 99.9% later |
| Page load (LCP, 4G mobile) | under 2.5 s |
| Chat: time to first token (p95) | under 2 s |
| Chat: full short answer (p95) | under 8 s |
| Not-in-notes refusal (no LLM call) | under 1 s |
| Upload to Ready, 50-page text PDF (p95) | under 90 s |
| Upload to Ready, 50-page scanned PDF (p95) | under 4 min |
| Mock test (10 Qs) generation (p95) | under 20 s |
| Notes PDF export (p95) | under 15 s |
| API error rate (5xx) | under 0.5% |

## 2. Performance Design

**Frontend**
- Next.js with server components, code-splitting, image optimisation, CDN caching for static assets.
- Streaming answers (SSE) so the user sees text immediately.
- Optimistic UI, skeleton loaders, upload progress. Light bundle (watch fonts: subset Indic fonts, `font-display: swap`).
- PWA and offline shell. Works on slow 3G/4G (important for students).

**Backend**
- Async I/O (FastAPI + asyncpg), connection pooling (PgBouncer).
- Heavy work (OCR, embedding, export) is **never** in the request path. It goes through the queue.
- Direct-to-storage uploads, so the API never carries large files.
- Redis caching: embeddings by chunk hash, popular query embeddings, repeated Q&A (short TTL), rate-limit counters.

**Database and retrieval**
- HNSW index on embeddings, GIN on `tsv`, B-tree on `library_id` and `owner_id`.
- Always filter by library before ranking. Tune `hnsw.ef_search` and `m` for recall vs latency.
- Retrieve 30, rerank to 6 to 8. Keep prompts small, since fewer tokens means faster and cheaper.
- Relevance gate avoids needless LLM calls for out-of-scope questions.

**AI latency**
- Streaming. Small model for query rewrite/language detect. Larger model only for the final answer.
- Parallelise: embed query, keyword search and language detection run concurrently.
- Batch embeddings during ingestion. Parallel OCR per page.

## 3. Scalability

- API and workers are stateless containers. Scale horizontally (autoscale on CPU and queue depth).
- Separate worker pools: `ingest-light` (text), `ingest-ocr` (heavy), `export`. One heavy user cannot starve the others.
- Per-user concurrency limits and fair queueing.
- DB: start with a single managed Postgres plus a read replica later. Partition `chunks` by hash of `library_id` if it passes tens of millions of rows.
- Rough capacity planning: 1 chunk is about 500 tokens and one 1024-dim vector is about 4 KB, so 1M chunks is about 4 GB of vectors plus index overhead. Plan RAM accordingly.

## 4. Reliability

| Failure | Behaviour |
|---|---|
| LLM provider timeout or 5xx | Retry with backoff, then a fallback model, then a friendly error. Never fake an answer |
| OCR/embedding failure | Retry 3x, then mark the file `failed` with a clear reason and a "Retry" button |
| Worker crash mid-job | Jobs are idempotent and re-queued. Dead-letter queue and an alert |
| Redis down | Degrade gracefully: skip caching, use a DB-based rate-limit fallback |
| DB failover | Managed HA with automatic failover, app reconnects with retry |
| Bad deploy | Rolling or blue-green deploy, health checks, one-click rollback |
| Traffic spike | Autoscale, queue absorbs spikes, show "processing" states honestly |

Practices:
- Health endpoints (`/healthz`, `/readyz`), timeouts on every outbound call, circuit breakers on vendors.
- Idempotency keys on upload-complete, test submission and payments.
- Automated daily DB backups, PITR enabled, **restore drill monthly**.
- Graceful degradation: if the LLM is down, the user can still browse files and past answers.

## 5. Observability

- **Metrics**: request rate/latency/errors, queue depth, job duration, LLM latency and tokens, cost per user, cache hit rate, retrieval score distribution.
- **Logs**: structured JSON with request IDs (no note content).
- **Tracing**: OpenTelemetry across API, worker, and vendor calls.
- **Errors**: Sentry (frontend and backend).
- **Uptime**: external probe every minute, public **status page**.
- **Alerts**: p95 latency, error rate, queue backlog, failed-job rate, spend per day, disk/DB connections.
- **Quality dashboard**: groundedness and refusal rates from the eval set and thumbs up/down feedback.

## 6. Load and Resilience Testing

- k6 scenarios: 500 concurrent chatters, 50 simultaneous uploads, a test-generation burst.
- Soak test (2 to 4 h) to find memory leaks.
- Chaos checks: kill a worker, block the LLM API, slow the DB.
- Run before every major release. Compare against the SLO table.

## 7. Trust (the "trusted" part)

Users must feel safe and confident that answers are right.

1. **Citations on every answer**, with the exact snippet. Users can verify.
2. **Honest refusals**: "Ye tumhare notes me nahi mila" is better than a confident wrong answer.
3. **Clear privacy promise** on the homepage: private by default, never used to train AI, delete anytime.
4. **User control**: delete file, delete account, export data. One click.
5. **Transparent status**: public status page, clear processing states, no silent failures.
6. **Feedback loop**: thumbs up/down and "report wrong answer" feed the eval set.
7. **Language honesty**: languages are labelled Stable or Beta based on eval scores.
8. **Real company details**: contact email, grievance officer, Privacy Policy and Terms visible in the footer.
9. **Security basics visible**: HTTPS, no ads or trackers on the study screens, minimal permissions.

## 8. Launch Readiness Checklist

- [ ] All SLOs met in the load test
- [ ] Eval set: groundedness at least 95%, refusal accuracy at least 95% (per launch language)
- [ ] Alerts wired to a real phone or Slack. On-call defined
- [ ] Backup restore tested
- [ ] Status page live
- [ ] Rollback tested
- [ ] Mobile 4G test on a low-end Android phone
