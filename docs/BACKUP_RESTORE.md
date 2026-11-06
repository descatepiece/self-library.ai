# Self Library: Backup & Disaster Recovery Runbook

This runbook defines the backup strategy, restore drills, and recovery procedures required by `BACKEND_DESIGN.md` Section 11 and Section 13.

---

## 1. Backup Strategy Overview

| Component | Target Location | Frequency | Retention | Encryption |
|---|---|---|---|---|
| **MongoDB Atlas Database** | Encrypted gzip archive in Cloudflare R2 (`backups/daily/`) | Daily (automated cron) | 30 days rolling | Server-side AES-256 (R2) + optional GPG |
| **Document Blobs (PDF/DOCX/PPTX)** | Cloudflare R2 bucket (`self-library`) | Continuous / Upload-time | Permanent until user deletion | Server-side encryption |
| **Audit Logs** | MongoDB `auditLogs` collection + daily archive | Continuous | 365 days (TTL index) | Truncated SHA-256 IP hashes |

---

## 2. Daily Backup Execution

Automated daily cron invokes:

```bash
# Export all collections, compress with gzip, and store archive
node scripts/backup-db.mjs
```

### Script Output:
- `backup-selflibrary-YYYY-MM-DDTHH-mm-ss.json.gz`
- Document count verification per collection (`users`, `libraries`, `documents`, `chunks`, `conversations`, `messages`, `tests`, `testAttempts`, `generatedNotes`, `usageEvents`, `auditLogs`).

---

## 3. Monthly Disaster Recovery & Restore Drill

Perform this drill once every month on a staging database to guarantee recovery viability.

### Step-by-Step Drill Procedure:

1. **Download the latest daily backup archive from R2**:
   ```bash
   aws s3 cp s3://self-library-backups/backup-selflibrary-latest.json.gz ./restore-test.json.gz --endpoint-url $R2_ENDPOINT
   ```

2. **Execute restore into an isolated staging database (`selflibrary_drill`)**:
   ```bash
   RESTORE_DB=selflibrary_drill node scripts/restore-db.mjs ./restore-test.json.gz
   ```

3. **Verify Data Integrity**:
   - Confirm user count matches:
     ```js
     db.users.countDocuments()
     ```
   - Verify chunks vector index integrity:
     ```js
     db.chunks.findOne({ embedding: { $exists: true } })
     ```
   - Verify library and document associations:
     ```js
     db.documents.countDocuments({ status: "ready" })
     ```

4. **Drop the temporary drill database**:
   ```bash
   mongosh "$MONGODB_URI" --eval "db.getSiblingDB('selflibrary_drill').dropDatabase()"
   ```

5. **Log Drill Completion**: Record date, operator, backup timestamp, and total restore duration in the engineering log.

