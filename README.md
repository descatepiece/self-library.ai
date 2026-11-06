# Self Library

Upload your notes (PDF, PPT, DOCX, images). Ask questions, take mock tests, and get clean notes, **only from your own material, in your own language** (Hinglish, English, Hindi, Marathi, Kannada and more).

## Documents

| File | What it is |
|---|---|
| [PRD.md](PRD.md) | Product requirements: vision, features, metrics, roadmap |
| [TRD.md](TRD.md) | Technical design: architecture, RAG pipeline, APIs, stack |
| [SECURITY.md](SECURITY.md) | Threat model, controls, privacy/legal, pre-launch checklist |
| [PERFORMANCE_RELIABILITY.md](PERFORMANCE_RELIABILITY.md) | SLOs, speed and reliability design, trust |
| [PROMPTS.md](PROMPTS.md) | Grounded Q&A, test, notes and grading prompts |
| [schema.sql](schema.sql) | Database schema with pgvector and Row-Level Security |
| [.env.example](.env.example) | All configuration variables |
| [docker-compose.yml](docker-compose.yml) | Local Postgres(pgvector), Redis, MinIO, ClamAV |

## Suggested Repository Layout

```
self-library/
  apps/web/        Next.js frontend
  apps/api/        FastAPI backend
  apps/worker/     ingestion workers (scan, OCR, chunk, embed)
  db/schema.sql    (move schema.sql here)
  docs/            (move the .md documents here)
  docker-compose.yml
  .env.example
```

## Quick Start (dev)

```bash
cp .env.example .env          # fill ANTHROPIC_API_KEY and others
docker compose up -d          # Postgres+pgvector, Redis, MinIO, ClamAV
# then start api, worker, and web (see each app's README once created)
```

## Core Principles

1. **Grounded**: answers come only from the user's notes, with citations. Otherwise: "not in your notes".
2. **Private**: per-user isolation (RLS), no training on user data, delete anytime.
3. **Multilingual**: any language in, same language out, Hinglish first-class.
4. **Fast and reliable**: streaming answers, async ingestion, monitored SLOs.

## Build Order (recommended)

1. Prototype: PDF to chunks to embeddings to Q&A with citations (CLI or one page).
2. Build the eval set (in-scope, out-of-scope, injection) **before** tuning prompts.
3. Auth, libraries, upload pipeline, security baseline.
4. Mock tests, notes generator, export.
5. More languages, payments, load test, pen-test, launch.
