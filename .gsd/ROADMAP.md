---
milestone: MVP v0.1
version: 0.1.0
updated: 2026-10-31
---

# Roadmap

> **Current Phase:** 1 - Foundation Stabilization
> **Status:** executing

## Must-Haves (from SPEC)

- [x] Grounded RAG pipeline with citations
- [x] Multilingual support (Hinglish, Hindi, Marathi, Kannada)
- [x] Mock test generation with auto-scoring
- [x] Duplicate detection by file hash
- [x] File size/type validation
- [x] DPDP Act 2023 minor consent
- [ ] Notes export (PDF/DOCX)
- [ ] User auth (Google/email OTP)

## Phases

### Phase 1: Foundation Stabilization
**Status:** 🔄 In Progress
**Objective:** Fix critical bugs and close loopholes in the existing web app (topbar disappearing, auth bypass, missing file validation, TypeScript errors).
**Requirements:** REQ-01 through REQ-06

**Plans:**
- [x] Plan 1.1: Fix topbar disappearing on client-side navigation
- [x] Plan 1.2: Set web logo (logobur.svg) across all routes
- [x] Plan 1.3: Close auth loopholes (signIn/signUp validation, DPDP consent)
- [x] Plan 1.4: Add file upload validation + duplicate detection
- [ ] Plan 1.5: Verify build, tests, and all routes

---

### Phase 2: Notes Export
**Status:** ⬜ Not Started
**Objective:** Implement clean notes generation with PDF/DOCX export.
**Depends on:** Phase 1

**Plans:**
- [ ] Plan 2.1: Notes studio - generate topic-wise notes/summary
- [ ] Plan 2.2: Export notes as PDF/DOCX with Indic font support

---

### Phase 3: User Auth (OAuth/OTP)
**Status:** ⬜ Not Started
**Objective:** Replace localStorage-based mock auth with real authentication provider.
**Depends on:** Phase 1

**Plans:**
- [ ] Plan 3.1: Integrate Supabase Auth / Clerk / Auth.js
- [ ] Plan 3.2: JWT in HttpOnly cookie, refresh rotation

---

### Phase 4: Polish & Launch Prep
**Status:** ⬜ Not Started
**Objective:** Final testing, load testing, security baseline, deploy readiness.
**Depends on:** Phase 3

**Plans:**
- [ ] Plan 4.1: Eval set for groundedness and refusal accuracy
- [ ] Plan 4.2: Security scan and pen-test baseline

---

## Progress Summary

| Phase | Status | Plans | Complete |
|-------|--------|-------|----------|
| 1 | 🔄 | 4/5 | 80% |
| 2 | ⬜ | 0/2 | — |
| 3 | ⬜ | 0/2 | — |
| 4 | ⬜ | 0/2 | — |

---

## Timeline

| Phase | Started | Completed | Duration |
|-------|---------|-----------|----------|
| 1 | 2026-10-31 | — | — |
| 2 | — | — | — |
| 3 | — | — | — |
| 4 | — | — | — |

---

## Status Icons

- ⬜ Not Started
- 🔄 In Progress
- ✅ Complete
- ⏸️ Paused
- ❌ Blocked

## Guidelines

- 3-5 phases per milestone
- Each phase has clear deliverable
- Dependencies flow forward
- Update status as work progresses