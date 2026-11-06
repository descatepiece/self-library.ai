# Production Deployment Checklist

## Pre-Deploy (Mandatory)

### 1. Environment Variables
- [ ] Copy `.env.example.production` → `.env` on deployment target
- [ ] Copy `apps/api/.env.example.production` → `apps/api/.env` on deployment target
- [ ] Generate new `AUTH_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- [ ] Set real `MONGODB_URI` (MongoDB Atlas or self-hosted)
- [ ] Set real `GEMINI_API_KEY` or `ANTHROPIC_API_KEY`
- [ ] Set `NODE_ENV=production`
- [ ] Set `STORAGE_PROVIDER=r2` (not `local` for production)
- [ ] Set `SENTRY_DSN` for error tracking
- [ ] **Never commit `.env` files** — they are gitignored

### 2. Infrastructure
- [ ] MongoDB running and accessible (Atlas M0+ or self-hosted)
- [ ] ClamAV running (or set `CLAMAV_ENABLED=false` to skip)
- [ ] Cloudflare R2 / S3 bucket created for file storage
- [ ] Domain configured with DNS pointing to API + frontend
- [ ] SSL/TLS certificates (Let's Encrypt or Cloudflare)

### 3. Build & Test
- [ ] `npm run build` passes in `apps/api`
- [ ] `npm run build` passes in `apps/web`
- [ ] API tests pass with MongoDB running: `npm test --prefix apps/api`
- [ ] Web tests pass: `npm test --prefix apps/web`

### 4. Security
- [ ] No `.env` files in git history: `git log --all -- .env` returns empty
- [ ] `npm audit --production` shows no critical/high vulnerabilities
- [ ] `AUTH_SECRET` is not a default/dev value
- [ ] `CLAMAV_ENABLED=true` in production
- [ ] `SENTRY_DSN` configured
- [ ] CORS `APP_ORIGIN` set to your real frontend domain
- [ ] Cookie `secure: true` in production (handled by `appConfig.isProd()`)

### 5. Deploy
- [ ] Run `scripts/deploy-api.ps1` (PowerShell) or `scripts/deploy-api.sh` (Bash)
- [ ] Verify API health: `curl https://api.yourdomain.com/healthz`
- [ ] Verify API readiness: `curl https://api.yourdomain.com/readyz`
- [ ] Deploy web: `scripts/deploy-web.ps1` or `scripts/deploy-web.sh`
- [ ] Verify frontend loads and can call API

## Post-Deploy
- [ ] Monitor Sentry for errors
- [ ] Monitor MongoDB connection pool
- [ ] Set up automated backups for MongoDB
- [ ] Set up log rotation
- [ ] Schedule security scan (gitleaks, npm audit) in CI

## What You Do NOT Need
- **Redis** — Not used. Jobs run via MongoDB collection; rate limiting uses `rate-limiter-flexible` with Mongo store.
- **PostgreSQL** — Not used. Your API uses MongoDB. `schema.sql` is leftover from the TRD design and is not applied.
- **CI/CD** — GitHub Actions workflow created at `.github/workflows/ci-cd.yml`. Configure repository secrets (`AUTH_SECRET`, `MONGODB_URI`, `GEMINI_API_KEY`, etc.) in GitHub Settings → Secrets and variables → Actions.
