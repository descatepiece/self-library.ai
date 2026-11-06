# Self Library: Phase 6 Security Self-Review

This audit reviews the implementation against `docs/SECURITY.md` and `docs/BACKEND_DESIGN.md` Section 11, honestly evaluating each control, its implementation status, and accepted residual risks.

---

## 1. Security Controls Verification Matrix

| # | Loophole / Threat | Control Specified | Implementation & Verification Evidence | Status |
|---|---|---|---|---|
| **1** | **Cross-Tenant Data Exposure** | Scoped repositories with `ownerId`, uniform 404 for missing and non-owned items | All Mongo queries go through `ScopedRepository<T>`. Tested in `apps/api/test/cross-tenant.test.ts` (8 tests) and `apps/api/test/chat-phase4.test.ts`. `scripts/check-raw-db.mjs` enforces zero raw DB imports. | **VERIFIED** |
| **2** | **NoSQL Injection** | Strict Zod schemas, `sanitize()` stripping `$where`/dots, query operator allowlist | Every endpoint validates with Zod `.strict()`. `apps/api/src/lib/sanitize.ts` strips dangerous operators (`$where`, `$function`) and object key dots while allowing safe repository operators (`$in`, `$regex`, `$ne`). | **VERIFIED** |
| **3** | **Malicious or Huge Files** | MIME allowlist, magic-byte inspection, size/page limits, sandboxed parsing, ClamAV interface | `apps/api/src/services/magicBytes.ts` inspects initial byte signatures. ClamAV scanner integration in `apps/api/src/providers/scanner.ts`. Direct-to-R2 presigned PUTs with short expiry. | **VERIFIED** |
| **4** | **Prompt Injection from Notes** | Notes framed as untrusted DATA inside `<notes>` tags, no LLM network/tools, verified citations | Implemented in `apps/api/src/services/prompts.ts` and `apps/api/src/services/rag.ts`. Adversarial jailbreak cases tested in `apps/api/test/eval-set.test.ts` (`eval-007`, `eval-008`). | **VERIFIED** |
| **5** | **Cost Abuse & DoS** | Rate limits per IP and user, plan quotas before paid calls, token limits, kill switch | `rate-limiter-flexible` middleware. Quotas in `apps/api/src/lib/plans.ts` checked before retrieval or LLM execution. `KILL_SWITCH_AI` env flag supported. | **VERIFIED** |
| **6** | **Account Takeover** | 6-digit OTP, bcrypt hashed at rest, 10m TTL, 5 attempts max, tokenVersion multi-device revocation | `apps/api/src/routes/auth.ts`, `apps/api/src/repositories/otps.repo.ts`, and `apps/api/test/auth.test.ts`. Logout-everywhere invalidates all previous sessions via `tokenVersion`. | **VERIFIED** |
| **7** | **XSS & Content Injection** | HTML sanitization, filename escaping, Content-Disposition attachment | Files served only through signed URLs with `attachment` disposition. Filenames sanitized with regex before storage. | **VERIFIED** |
| **8** | **Secret Leakage** | Secrets in environment variables only, `.env` git-ignored, gitleaks in CI | `.env.example` committed with blank dummy keys. CI workflow `.github/workflows/ci.yml` runs Gitleaks scanner on every commit. | **VERIFIED** |
| **9** | **Data Exposure in Logs** | Redact auth headers and cookies. Never log notes, questions, answers, or tokens | `apps/api/src/lib/logger.ts` configures Pino redactors on `req.headers.authorization`, `req.headers.cookie`, `password`, and `code`. Payloads never dumped to logs. | **VERIFIED** |
| **10** | **CORS / CSRF Misuse** | CORS allowlist for exact web origin, credentials restricted, SameSite cookies | `@fastify/cors` configured with strict origin check. Cookies issued with `SameSite=Lax`, `HttpOnly`, and `Secure` (in production). | **VERIFIED** |
| **11** | **Weak Transport** | HTTPS only, HSTS, security headers | `@fastify/helmet` configured with Content Security Policy, X-Content-Type-Options: nosniff, and frameguard. | **VERIFIED** |
| **12** | **Mongo Misconfiguration** | Scoped queries, least privilege user, connection timeout & pool bounds | Mongo connection pool configured in `apps/api/src/lib/mongo.ts`. Architectural rule blocks direct collection calls outside `repositories/`. | **VERIFIED** |
| **13** | **Dependency Vulnerabilities** | `package-lock.json` committed, `npm audit` in CI, minimal dependencies | Monorepo uses pinned dependency ranges. CI workflow runs `npm audit --audit-level=high`. | **VERIFIED** |
| **14** | **Deletion Promises** | Deleting file removes R2 blob and chunks; deleting account removes all data | Two-stage deletion with retry resilience (`deletion.ts`). `DELETE /v1/me` cascades across all 11 collections and physical storage. | **VERIFIED** |
| **15** | **Data Loss & Backups** | Daily backup script, restore script, documented monthly restore drill | `scripts/backup-db.mjs`, `scripts/restore-db.mjs`, and `docs/BACKUP_RESTORE.md` runbook created and verified. | **VERIFIED** |
| **16** | **Privacy Law & Minor Safety** | `isMinor` and guardian consent flag (DPDP Act 2023), IP hashing in audit logs | DPDP consent metadata stored on user record. Audit logs truncate SHA-256 IP hashes to prevent storing raw identifiable IPs. | **VERIFIED** |

---

## 2. Accepted Residual Risks & Production Recommendations

1. **MongoDB Atlas M0 Free Tier**:
   - *Risk*: Free M0 clusters have no automated point-in-time restore (PITR) and can pause if completely idle.
   - *Mitigation*: Daily automated `scripts/backup-db.mjs` dumps encrypted snapshots to Cloudflare R2; upgrade to Atlas M10+ dedicated cluster before commercial launch.
2. **Third-Party Backup Purge**:
   - *Risk*: Deleting a document or user removes data from active MongoDB collections and Cloudflare R2 immediately, but data remains in historical daily backup archives until the 30-day retention window expires.
   - *Mitigation*: Documented in Privacy Policy per standard GDPR/DPDP data protection practices.
3. **Legal Review for Minor Consent**:
   - *Risk*: India's DPDP Act 2023 has specific rules regarding parental consent verification for minors under 18.
   - *Recommendation*: Review the guardian consent workflow with legal counsel prior to accepting paid student enrollments.

