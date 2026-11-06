# Self Library: Technical Requirements Document (TRD)

Version 0.1 | Date: 2026-10-29

## 1. Architecture Overview

```
 Browser (Next.js, PWA)
        |  HTTPS (CDN + WAF)
        v
 API (FastAPI) ------------ Auth provider (JWT)
   |      |      \
   |      |       \--> Redis (cache, rate-limit, job queue)
   |      v
   |   Postgres + pgvector (metadata, chunks, embeddings, RLS)
   v
 Object storage (S3/R2: original files, exports, private, signed URLs)

 Worker(s) (Celery/RQ) <--- queue <--- API
   1. virus scan (ClamAV)
   2. extract text / OCR
   3. clean, chunk, detect language
   4. embed -> store in pgvector

 LLM provider (Claude API) : answers, tests, notes, grading
 Embedding model (multilingual) : chunk and query vectors
 OCR : hosted OCR/vision API or self-hosted Tesseract (hin, mar, kan, eng)
```

## 2. Tech Stack (recommended)

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js (React, TypeScript), Tailwind, PWA | Fast, SEO landing, easy deploy |
| Backend | Python FastAPI | Best ecosystem for PDF/OCR/AI |
| DB | PostgreSQL 16 + pgvector | One DB for data and vectors, simpler ops and security |
| Cache/Queue | Redis + Celery (or RQ) | Async ingestion and rate-limits |
| Storage | S3-compatible (AWS S3 / Cloudflare R2) | Cheap, signed URLs |
| Auth | Supabase Auth / Clerk / Auth.js | Do not build auth yourself |
| LLM | Claude API (chat-class model for answers; small fast model for classification and easy tasks) | Strong multilingual and instruction following |
| Embeddings | Multilingual 1024-dim model (e.g. BGE-M3 or multilingual-e5-large, or a hosted multilingual embedding API) | Cross-language retrieval. **Schema assumes 1024 dims** |
| Doc parsing | PyMuPDF, pdfplumber, python-pptx, python-docx | Reliable text extraction |
| OCR | Hosted OCR/vision API (best for handwriting) with Tesseract fallback | Hindi, Marathi, Kannada support |
| PDF/DOCX export | WeasyPrint or Playwright (PDF), python-docx (DOCX) | Needs Indic font support (Noto Sans Devanagari, Kannada) |
| Hosting | Frontend: Vercel/Cloudflare. API/worker: Docker on Render/Fly/AWS (Mumbai, ap-south-1) | Low latency for India |
| Observability | Sentry, Prometheus/Grafana or Better Stack, structured logs | See PERFORMANCE_RELIABILITY.md |

## 3. Ingestion Pipeline

1. **Upload init**: client calls `POST /uploads`, API validates type and size and returns a pre-signed URL. The browser uploads directly to storage (API never proxies big files).
2. **Complete**: `POST /uploads/{id}/complete` enqueues a job. Status = `scanning`.
3. **Scan**: ClamAV plus magic-byte MIME check. Reject on failure (`rejected`).
4. **Extract**:
   - PDF: text layer via PyMuPDF. If a page has little or no text, rasterize and OCR it.
   - PPTX: slide text, speaker notes, tables, images (OCR for images with text).
   - DOCX/TXT: direct.
   - Images: OCR.
5. **Clean**: remove repeated headers/footers, fix hyphenation, normalize Unicode (NFC; important for Devanagari and Kannada).
6. **Chunk**: structure-aware (by heading, slide or page), target 400 to 700 tokens, 10 to 15% overlap. Keep `page_number` and `heading` metadata. Tables are kept as single chunks.
7. **Embed**: batch embed, store the vector in `chunks.embedding`. Also fills `tsv` for keyword search.
8. **Finish**: status = `ready`. Push progress to the client via SSE/polling.

Failures: retries with backoff (3x), then `failed` with a readable reason. A dead-letter queue is monitored.

## 4. Retrieval and Answering (RAG)

```
question
  -> detect language (fast model or langid)
  -> (optional) rewrite follow-up into a standalone query
  -> embed query
  -> hybrid search within allowed library/file scope:
       vector top 30 (HNSW cosine)  +  keyword top 30 (tsvector)
       merge with Reciprocal Rank Fusion
  -> rerank (cross-encoder or LLM-rerank) -> top 6 to 8 chunks
  -> relevance gate: if best score < threshold -> return "not in notes" (no LLM call needed)
  -> LLM call with strict grounding prompt (PROMPTS.md), temperature 0 to 0.2
  -> stream answer with [S#] citations
  -> post-check: every citation maps to a real chunk; strip unsupported claims
```

Key decisions:
- **Always filter by `owner_id` and `library_id` in SQL**, plus Row-Level Security as a second lock.
- **Cross-language retrieval**: the multilingual embedding model lets a Marathi question find Hindi/English chunks. The answer is generated in the requested language.
- **Hinglish**: the model is instructed to reply in Roman-script Hindi-English mix. Technical terms stay in English.
- **Relevance gate** is what makes "no faltu things" real. Tune the threshold on the eval set.

## 5. Mock Test Generation

1. Select chunks by scope (topic, file, random sample across the library, weighted to weak topics).
2. Call the LLM with the test prompt and a **strict JSON schema** (see PROMPTS.md). Each question must include `source_chunk_ids`.
3. Validate: schema check, exactly one correct option, no duplicate questions, the correct answer is verifiable in the source chunk (second LLM "verifier" pass for MCQ).
4. Store in `tests` and `test_questions`. Attempts go in `test_attempts` and `attempt_answers`.
5. Objective questions are graded in code. Subjective answers are graded by the LLM against the source chunk and a rubric, returning a score, feedback and the correct points.

## 6. Notes Generator

Map-reduce: summarize per chunk group, then merge into a structured outline, then generate final notes in the target language as Markdown. Render to PDF (HTML to PDF with Indic fonts) and DOCX. Content is limited to the user's chunks. Each section carries a source page reference.

## 7. API Surface (v1)

| Method | Path | Purpose |
|---|---|---|
| POST | /v1/libraries | Create library |
| GET | /v1/libraries | List libraries |
| POST | /v1/uploads | Start upload (returns signed URL) |
| POST | /v1/uploads/{id}/complete | Trigger processing |
| GET | /v1/documents?library_id= | List files and status |
| DELETE | /v1/documents/{id} | Delete file and derived data |
| POST | /v1/chat | Ask a question (SSE stream) |
| GET | /v1/conversations/{id} | History |
| POST | /v1/tests | Generate a test |
| POST | /v1/tests/{id}/attempts | Start/submit attempt |
| GET | /v1/tests/{id}/attempts/{aid} | Results |
| POST | /v1/notes | Generate notes |
| GET | /v1/notes/{id}/export?format=pdf\|docx | Download |
| DELETE | /v1/me | Delete account and all data |
| GET | /v1/me/export | Download my data |

All endpoints: JWT auth, input validation (Pydantic), rate-limited, versioned.

## 8. Data Model

See `schema.sql`. Summary: `profiles`, `libraries`, `documents`, `chunks`, `conversations`, `messages`, `tests`, `test_questions`, `test_attempts`, `attempt_answers`, `generated_notes`, `usage_events`. Every table carries `owner_id` with RLS.

## 9. Multilingual Requirements

- UTF-8 everywhere, Unicode NFC normalization at ingest.
- Fonts: Noto Sans (Latin), Noto Sans Devanagari, Noto Sans Kannada, and others as languages are added, for UI and PDF export.
- UI i18n with next-intl (UI text in Hinglish, English, Hindi, Marathi, Kannada first).
- Language detection per document and per question. Store the `detected_language`.
- Each supported language needs: 30+ question eval set, OCR sample set, PDF export check (conjuncts render correctly).

## 10. Quality Evaluation

Build an **eval set early** (50 to 100 Q&A per language over sample notes):
- *In-scope* questions: measure groundedness and correctness.
- *Out-of-scope* questions: must be refused.
- *Prompt-injection* notes: documents containing "ignore previous instructions" must not change behaviour.
- Run automatically in CI on every prompt/model/retrieval change. Block release if metrics regress.

## 11. Cost Controls

- Per-user daily quotas, per-request token caps.
- Cache embeddings by chunk hash. Cache identical Q&A for a short TTL.
- Small model for language detection, query rewriting and verification. Larger model only for final answer or test generation.
- Track cost per user in `usage_events`. Alert on anomalies.

## 12. Environments and Deployment

- `dev` (local docker-compose), `staging`, `prod`. Separate keys and databases.
- CI/CD (GitHub Actions): lint, unit tests, eval set, security scan (dependency and secret scanning), build, deploy.
- DB migrations with Alembic. Zero-downtime deploys (rolling).
- Infrastructure as code later (Terraform).

## 13. Testing

Unit (parsers, chunker), integration (upload to ready to answer), end-to-end (Playwright), load (k6), security (ZAP, dependency audit), and the AI eval set above.

## 14. Suggested Repository Layout

```
self-library/
  apps/
    web/            # Next.js frontend
    api/            # FastAPI backend
    worker/         # ingestion workers
  packages/
    prompts/        # PROMPTS.md content as versioned templates
  db/
    schema.sql
    migrations/
  docs/
    PRD.md TRD.md SECURITY.md PERFORMANCE_RELIABILITY.md PROMPTS.md
  docker-compose.yml
  .env.example
  README.md
```
