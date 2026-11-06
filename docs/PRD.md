# Self Library: Product Requirements Document (PRD)

Version 0.1 | Date: 2026-10-29 | Status: Draft

## 1. Vision

**Self Library** is a personal AI study library. A student uploads their own notes (PDF, PPT, images, docs) once. After that they can ask questions, take mock tests, and generate clean revision notes, all strictly based on *their own material*, in *their own language*.

> "Meri notes, meri language, sirf mere notes se jawab."

## 2. Problem

- Students have notes scattered across PDFs, PPTs, phone photos and handwritten pages. Finding one answer is slow.
- General chatbots answer from the internet, not from the student's syllabus or teacher's notes. They also hallucinate, which is dangerous before exams.
- Most tools are English-first. Students in India think and study in Hindi, Marathi, Kannada, Hinglish and other languages.
- Making mock tests and clean notes by hand takes hours.

## 3. Target Users

| Persona | Need |
|---|---|
| College student (Hinglish) | Quick answers and revision from class PPTs and PDFs |
| Regional-medium school student (Marathi, Kannada, Hindi) | Ask doubts in mother tongue, get tests |
| Competitive exam aspirant | Large note collections, many mock tests, weak-topic tracking |
| Teacher or tutor | Turn own notes into tests and clean handouts |

## 4. Goals and Non-Goals

**Goals**
1. Answers come **only** from uploaded notes, with source citations (file and page).
2. Any language in, same language out (Hinglish is first-class).
3. Mock tests generated from the notes, auto-scored, with explanations.
4. Clean, well-structured notes exportable as PDF/DOCX.
5. Fast, secure, trustworthy. The user's notes stay private.

**Non-Goals (v1)**
- Not a general-purpose chatbot or search engine.
- No sharing marketplace or public notes (v2+).
- No video/audio lecture ingestion in MVP.
- No native mobile app in MVP (responsive web/PWA only).

## 5. Core Rule: Grounding

The single most important product rule:

1. The bot answers using only retrieved chunks from the user's library.
2. If the answer is not in the notes, the bot clearly says so ("Ye tumhare notes me nahi mila") and never guesses.
3. Every answer shows citations (file name and page/slide).
4. **Strict mode** (default) is notes-only. **Extended mode** is optional and off by default. It allows outside knowledge but labels it clearly as "Not from your notes".

## 6. Features

### F1. Accounts and Libraries
- Sign up with Google or email/OTP.
- Create multiple libraries (e.g. "Physics Sem 3", "UPSC History").
- Choose the preferred language in settings (default Hinglish).

### F2. Upload
- Supported: PDF, PPTX, DOCX, TXT/MD, JPG/PNG/WEBP (scanned or handwritten via OCR).
- Drag and drop, multi-file, with progress states: Uploaded, Scanning, Processing, Ready, Failed.
- Limits (free): 20 MB per file, 10 files per library, 100 pages per file. Pro gets more.
- Duplicate detection (same file hash).
- User can delete a file and all its derived data instantly.

### F3. Ask Your Notes (Chat)
- Library-wide or per-file scope.
- Streaming answers with citations, tap a citation to open the exact page/snippet.
- Follow-up questions keep context.
- Answer styles: Short, Detailed, Explain like I'm 15, Exam-style (points).
- Voice input later (v2).

### F4. Multilingual
- Ask in any language. Notes can be in a different language than the question.
- Answer language options: "Same as my question" (default), or a fixed language.
- Hinglish (Hindi in Roman script mixed with English) is a first-class mode.
- Launch set: Hinglish, English, Hindi, Marathi, Kannada. Then Tamil, Telugu, Bengali, Gujarati, Malayalam, Punjabi, Urdu, etc. Quality is tested per language before it is marked "supported".

### F5. Mock Tests
- Question types: MCQ, True/False, Fill-in-the-blank, Short answer, Long answer.
- Choose scope (library, file, chapter/topic), number of questions, difficulty, time limit.
- Auto-score objective questions. Short and long answers are graded by AI against the notes, with a rubric.
- Each question has an answer, an explanation and a source page.
- Result screen: score, weak topics, "Retry wrong questions".
- Export test as PDF (question paper plus answer key).

### F6. Clean Notes Generator
- Outputs: Topic-wise notes, one-page summary, flashcards, formula/definition sheet, Q&A sheet.
- Built only from the user's notes, in the chosen language.
- Export to PDF and DOCX. Editable before export.

### F7. Safety and Trust Features
- Privacy page in plain language, "Delete my data" button, "Download my data".
- "Why this answer?" panel shows the exact retrieved snippets.

## 7. Acceptance Criteria (key stories)

| Story | Acceptance |
|---|---|
| Upload a 50-page PDF | Becomes "Ready" within 90 s (p95); progress is visible |
| Ask a question answerable from notes | Answer streams in under 2 s to first token (p95); includes at least one citation |
| Ask something NOT in notes (Strict) | Bot refuses to guess, says it's not in the notes, and suggests the closest topic |
| Ask in Marathi about Hindi notes | Answer is in Marathi and is accurate to the notes |
| Generate a 10-question MCQ test | Delivered in under 20 s; every question has a source and a single correct answer |
| Delete a file | Chunks, embeddings and the stored file are gone within 24 h (target: instant) |

## 8. Success Metrics

- **Groundedness**: at least 95% of sampled answers fully supported by notes (measured on the eval set, see TRD).
- **Refusal accuracy**: at least 95% correct "not in notes" on out-of-scope questions.
- Activation: % of new users who upload and ask within the first session (target 60%).
- Week-4 retention (target 25%).
- Tests taken per active user per week.
- p95 time-to-first-token and upload-to-ready time (see PERFORMANCE_RELIABILITY.md).

## 9. Pricing (draft)

| | Free | Pro (about Rs 149 to 199/month, to validate) |
|---|---|---|
| Libraries | 3 | Unlimited |
| Storage | 100 MB | 5 GB |
| Questions/day | 30 | 500 |
| Mock tests/month | 5 | Unlimited |
| Export PDF/DOCX | With small watermark | Clean |
| OCR pages/month | 50 | 1000 |

Student discount and a college/teacher plan come later.

## 10. Roadmap

| Phase | Weeks | Scope |
|---|---|---|
| 0. Prototype | 1 to 2 | Upload PDF, chunk, embed, ask with citations (single user) |
| 1. MVP | 3 to 8 | Auth, libraries, PPTX/DOCX/image OCR, strict grounding, Hinglish/Hindi/English, mock test MCQ, basic notes PDF, rate limits, security baseline |
| 2. Beta | 9 to 14 | Marathi/Kannada and more languages, all question types, weak-topic analytics, flashcards, payments, PWA |
| 3. Launch | 15 to 20 | Pen-test, load test, status page, referral, teacher plan |
| 4. Later | | Voice, shared libraries (with permission), audio/video, mobile app |

## 11. Risks

| Risk | Mitigation |
|---|---|
| Hallucination | Strict prompt, retrieval threshold, citations, eval set, refusal tests |
| Poor OCR on handwriting | Preview extracted text, let user correct, use a strong OCR/vision model |
| Weak quality in some languages | Per-language eval before launch; label as Beta |
| Copyright (users upload books) | Private-only storage, ToS, takedown process, no sharing in v1 |
| Cost spikes (LLM/OCR) | Quotas, caching, smaller models for easy tasks, per-user cost tracking |
| Privacy or data leak | See SECURITY.md |
| Students under 18 | Parental-consent flow as required by DPDP Act 2023 (confirm with a lawyer) |

## 12. Open Questions

1. Who is the first target group: college or school students?
2. Free-only at launch or a paid plan from day one?
3. Hosting region and budget?
4. Solo build or a team (affects scope)?
