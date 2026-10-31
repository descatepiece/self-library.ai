# SPEC.md — Project Specification

> **Status**: `FINALIZED`
>
> ⚠️ **Planning Lock**: No code may be written until this spec is marked `FINALIZED`.

## Vision

Self Library is a personal AI study library. A student uploads their own notes (PDF, PPT, images, docs) once. After that they can ask questions, take mock tests, and generate clean revision notes — all strictly based on *their own material*, in *their own language* (Hinglish, English, Hindi, Marathi, Kannada and more).

## Goals

1. **Grounded answers** — Answers come only from retrieved chunks from the user's library, with source citations (file and page). If not in notes, the bot clearly refuses to guess.
2. **Multilingual** — Any language in, same language out. Hinglish is first-class.
3. **Mock tests** — Generate MCQ tests from notes, auto-scored, with explanations and source references.
4. **Clean notes generator** — Topic-wise notes, one-page summary, flashcards, formula sheets exportable as PDF/DOCX.
5. **Privacy & trust** — Per-user isolation (RLS), no training on user data, delete anytime. DPDP Act 2023 compliant.

## Non-Goals (Out of Scope)

- Not a general-purpose chatbot or search engine (v1).
- No sharing marketplace or public notes (v2+).
- No video/audio lecture ingestion in MVP.
- No native mobile app in MVP (responsive web/PWA only).

## Constraints

- File upload: max 20 MB per file, 10 files per library, 100 pages per file (free tier).
- Duplicate detection by file hash within the same library.
- Embedding dimension: 1024-dim (BGE-M3 or multilingual-e5-large).
- UI i18n with next-intl (Hinglish, English, Hindi, Marathi, Kannada first).
- Answers must include citations; strict mode is notes-only by default.

## Success Criteria

- [ ] Upload a 50-page PDF becomes "Ready" within 90s (p95); progress visible.
- [ ] Ask a question answerable from notes: answer streams in under 2s to first token (p95); includes at least one citation.
- [ ] Ask something NOT in notes (Strict): bot refuses to guess, says it's not in the notes, suggests closest topic.
- [ ] Generate a 10-question MCQ test: delivered in under 20s; every question has a source and single correct answer.
- [ ] Delete a file: chunks, embeddings, and stored file gone (target: instant).

## User Stories

### As a college student (Hinglish)
- I want to ask questions from my uploaded class notes in Hinglish.
- So that I can revise quickly before exams in my own language.

### As a regional-medium student (Marathi/Kannada/Hindi)
- I want to ask doubts in my mother tongue about my notes.
- So that I can understand concepts without language barriers.

### As a competitive exam aspirant
- I want to generate mock tests from my notes and track weak topics.
- So that I can practice and improve my weak areas.

## Technical Requirements

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Grounded RAG pipeline with citations | Must-have | Notes-only, no hallucination |
| Multilingual support (Hinglish, Hindi, Marathi, Kannada) | Must-have | Answer in same language as question |
| Mock test generation with auto-scoring | Must-have | MCQ with explanations and sources |
| Duplicate detection by file hash | Must-have | Within same library |
| File size/type validation | Must-have | 20MB max, allowed extensions |
| DPDP Act 2023 minor consent | Must-have | Parental consent for users under 18 |
| Notes export (PDF/DOCX) | Should-have | With source page references |
| User auth (Google/email OTP) | Should-have | JWT, HttpOnly cookies |

---

*Last updated: 2026-10-31*