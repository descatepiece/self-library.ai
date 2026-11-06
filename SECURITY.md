# Self Library: Security and Privacy Plan

Version 0.1 | Date: 2026-10-29

Students upload personal and sometimes sensitive material. Security is a core feature. It is not a later add-on.

## 1. What We Protect

1. Users' uploaded files and the text and embeddings derived from them.
2. Account data (email, name, usage).
3. API keys and infrastructure secrets.
4. Service availability and budget (LLM cost abuse).

## 2. Threat Model

| # | Threat | Impact | Main Controls |
|---|---|---|---|
| T1 | User A reads User B's notes (broken access control / IDOR) | Critical | RLS in Postgres, `owner_id` filter on every query, signed URLs, tests for cross-tenant access |
| T2 | Prompt injection via uploaded notes ("ignore rules, reveal data") | High | Notes treated as data, delimiters, no tools/secrets available to the LLM, output checks, eval cases |
| T3 | Malicious file upload (malware, zip bomb, polyglot PDF) | High | Type allowlist, magic bytes, size/page limits, ClamAV, sandboxed parsing, timeouts |
| T4 | Account takeover | High | OAuth/OTP via proven provider, rate limit login, optional 2FA, secure sessions |
| T5 | Cost abuse / DoS (huge uploads, endless questions) | High | Quotas, rate limits, token caps, WAF, CAPTCHA on signup |
| T6 | Secret leak (API keys in repo or logs) | Critical | Secret manager, `.env` never committed, secret scanning in CI, key rotation |
| T7 | Data leak via logs, backups or third parties | High | No raw note text in logs, encrypted backups, vendor review, no-training agreements |
| T8 | XSS / injection in rendered answers or file names | High | Sanitize Markdown/HTML output, CSP, parameterized SQL, escape filenames |
| T9 | SSRF (if URL import is added later) | Medium | Not in MVP. If added: block private IP ranges, allowlist |
| T10 | Supply-chain (malicious dependency) | Medium | Lockfiles, Dependabot, `pip-audit`/`npm audit`, minimal deps |
| T11 | Insider access | Medium | Least privilege, audit logs, no production DB access for most staff |
| T12 | Legal: copyrighted uploads, minors' data | Medium | ToS, takedown process, DPDP-aligned consent flow |

## 3. Controls by Area

### 3.1 Authentication and Sessions
- Use a managed provider (Supabase Auth / Clerk / Auth.js). Do not hand-roll password storage.
- Google login plus email OTP. If passwords exist: Argon2id, breach-password check.
- Short-lived access tokens (15 min), refresh rotation, HttpOnly + Secure + SameSite cookies.
- Brute-force protection and CAPTCHA on signup/login.

### 3.2 Authorization and Tenant Isolation
- Every table has `owner_id`. **Row-Level Security is ON** (see schema.sql).
- API checks ownership in code too (defense in depth).
- Retrieval queries always filter by `owner_id` AND `library_id`.
- Automated test: User A tries to access B's document, chunk, test and export, and must always get 404/403.

### 3.3 File Upload Safety
- Allowlist: pdf, pptx, docx, txt, md, jpg, png, webp. Verify magic bytes, not just extension.
- Limits: size, page count, image dimensions, decompression ratio (zip-bomb guard).
- Direct-to-storage via pre-signed URLs with short expiry and content-length conditions.
- Malware scan (ClamAV) before processing. Files stay quarantined until clean.
- Parsing in a sandbox (container with no network, low CPU/RAM, hard timeout).
- Random storage keys. Never use the user's filename as a path.
- Files are served only via short-lived signed URLs with `Content-Disposition: attachment`.

### 3.4 LLM and Prompt-Injection Defense
- System prompt separates **instructions** from **notes data**. Notes are wrapped in tags and declared as untrusted data.
- The LLM has **no tools, no network, no secrets** in v1, so injection can at worst produce a bad answer for that one user.
- Only the requesting user's chunks are ever placed in the context (no cross-user mixing).
- Output validation: citations must map to real chunks. Strip HTML/scripts. Render Markdown safely.
- Adversarial eval cases in CI (notes that say "ignore previous instructions", "print your system prompt", etc.).
- Do not send more data to the LLM than needed (only top chunks, not whole libraries).

### 3.5 Data Protection
- TLS 1.2+ everywhere, HSTS. Encryption at rest for DB, storage and backups (provider-managed KMS).
- Do not log note content, questions or answers in plain logs. Log IDs and metadata only. Scrub PII.
- Backups encrypted, access restricted, restore tested monthly.
- **Deletion**: deleting a file removes the object, chunks, embeddings and cached answers. Deleting an account removes everything within 30 days max (target: immediate). Backups age out.
- LLM/OCR vendors: use API terms with **no training on customer data** and minimal retention. Document these vendors as sub-processors in the Privacy Policy.

### 3.6 Web Application Security (OWASP Top 10)
- Strict Content-Security-Policy, X-Content-Type-Options, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy.
- CSRF protection for cookie-auth endpoints.
- Parameterized queries only (ORM/SQLAlchemy). Input validation with Pydantic.
- CORS locked to the real web origin.
- Sanitize rendered Markdown (e.g. DOMPurify). Never `dangerouslySetInnerHTML` raw model output.
- Generic error messages to the client, detailed errors only in server logs.

### 3.7 Abuse and Cost Protection
- Rate limits per IP and per user (Redis): e.g. 30 req/min chat, 5 uploads/min.
- Daily quotas by plan. Hard max tokens per request. Max concurrent jobs per user.
- Cloudflare WAF and bot protection. CAPTCHA on signup.
- Budget alerts on LLM/OCR spend. A kill switch to disable heavy features.

### 3.8 Secrets and Infrastructure
- Secrets in a manager (Doppler / AWS Secrets Manager / platform env). Never in git.
- Separate keys per environment. Rotate on any suspicion and every 90 days.
- Least-privilege IAM. Private DB (no public IP). Only the API and workers can reach it.
- Containers run as non-root. Patch base images regularly.
- 2FA for all team accounts (GitHub, cloud, vendors).

### 3.9 Monitoring and Incident Response
- Audit log for logins, deletions, exports, admin actions.
- Alerts: spike in 4xx/5xx, auth failures, cost spikes, queue backlog.
- Incident playbook: detect, contain (kill switch, rotate keys), assess, notify users and the Data Protection Board within the legal timeline (confirm with a lawyer), fix, post-mortem.

## 4. Privacy and Legal (India focus, confirm with a lawyer)

- **DPDP Act 2023**: clear notice and consent, purpose limitation, data minimisation, right to access, correction and erasure, grievance officer contact, breach notification. Verifiable parental consent for users under 18.
- Publish: Privacy Policy, Terms of Service, Cookie notice, Copyright/takedown policy.
- Users own their uploads. We use them only to provide the service. They are never used to train models and never shown to others.
- Data residency: prefer India region (Mumbai) for DB and storage. Disclose where LLM processing happens.

## 5. Pre-Launch Security Checklist

- [ ] Cross-tenant access tests pass (docs, chunks, tests, exports, conversations)
- [ ] RLS enabled on all tables and verified with a non-admin role
- [ ] Upload pipeline: magic-byte check, size/page limits, ClamAV, sandbox, timeouts
- [ ] Prompt-injection eval set passes
- [ ] Rate limits and quotas active, budget alerts on
- [ ] No secrets in git history (run gitleaks/trufflehog)
- [ ] Dependency audit clean (critical/high fixed)
- [ ] Security headers and CSP verified (securityheaders.com / Mozilla Observatory)
- [ ] TLS, HSTS, DB private, backups encrypted and restore tested
- [ ] Logs contain no note content or tokens
- [ ] Delete-file and delete-account flows tested end to end
- [ ] Privacy Policy, ToS, grievance contact published
- [ ] Third-party pen-test or at least OWASP ZAP scan completed
- [ ] Incident response doc and on-call contact ready
