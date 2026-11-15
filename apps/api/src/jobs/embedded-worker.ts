/**
 * embedded-worker.ts
 *
 * Runs the ingest job processor inside the same Node.js process as the API server.
 * This is required on single-process hosting (e.g., Render free tier) where you
 * cannot run a separate worker dyno.
 *
 * The embedded worker shares the already-open MongoDB connection from the main
 * server so we don't open a second connection pool.
 */

import crypto from 'crypto';
import { Db } from 'mongodb';
import { appConfig } from '../lib/config';
import { AppError } from '../lib/errors';
import { createLogger } from '../lib/logger';
import { getEmbeddingProvider } from '../providers/embedding';
import { getOcrProvider } from '../providers/ocr';
import { getMalwareScanner } from '../providers/scanner';
import { getStorageProvider } from '../providers/storage';
import { ChunksRepository } from '../repositories/chunks.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { JobsRepository } from '../repositories/jobs.repo';
import { runIngestJob } from '../services/ingest';

const log = createLogger('embedded-worker');
const POLL_MS = 2_000;

let stopping = false;
let inFlight = 0;
let workerStarted = false;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function runLoop(db: Db): Promise<void> {
  const workerId = `embedded-${crypto.randomBytes(4).toString('hex')}`;
  const jobs = JobsRepository.fromDb(db);
  const storage = getStorageProvider();
  const scanner = getMalwareScanner();
  const ocr = getOcrProvider();
  const embedder = getEmbeddingProvider();
  const ocrLanguages = appConfig.ocrLangs
    .split(/[+,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  log.info({ workerId }, 'Embedded ingest worker started');

  while (!stopping) {
    try {
      const job = await jobs.claimNext(workerId);
      if (!job) {
        await sleep(POLL_MS);
        continue;
      }

      inFlight += 1;
      log.info({ jobId: job._id.toHexString(), type: job.type }, 'Claimed job');

      const heartbeat = setInterval(() => {
        jobs.heartbeat(job._id, workerId).catch(() => undefined);
      }, 20_000);

      try {
        if (job.type === 'ingest') {
          const documents = DocumentsRepository.fromDb(db, job.ownerId);
          const chunks = ChunksRepository.fromDb(db, job.ownerId);
          await runIngestJob(job, {
            documents,
            chunks,
            storage,
            scanner,
            ocr,
            embedder,
            ocrLanguages,
          });
        } else {
          log.warn({ type: job.type }, 'Unsupported job type; marking failed');
          await jobs.markFailed(job._id, `unsupported job type ${job.type}`, false);
          continue;
        }

        await jobs.markSucceeded(job._id);
        log.info({ jobId: job._id.toHexString() }, 'Job succeeded');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'unknown';
        const code = err instanceof AppError ? err.code : 'INTERNAL';
        const retry =
          job.attempts < job.maxAttempts &&
          code !== 'UNSAFE_FILE' &&
          code !== 'UNSUPPORTED' &&
          code !== 'UNREADABLE_SCAN';
        log.warn({ err, jobId: job._id.toHexString(), retry }, 'Job failed');
        await jobs.markFailed(job._id, message, retry);
      } finally {
        clearInterval(heartbeat);
        inFlight -= 1;
      }
    } catch (err) {
      log.error({ err }, 'Worker loop unexpected error; recovering after 5 s');
      await sleep(5_000);
    }
  }

  log.info('Embedded worker loop stopped');
}

/**
 * Start the embedded worker. Safe to call multiple times – only starts once.
 * @param db  The already-connected MongoDB Db instance from the main server.
 */
export function startEmbeddedWorker(db: Db): void {
  if (workerStarted) return;
  workerStarted = true;
  void runLoop(db);
}

/**
 * Signal the worker to stop accepting new jobs and wait for in-flight jobs to drain.
 * Returns when drained or after 25 s timeout.
 */
export async function stopEmbeddedWorker(): Promise<void> {
  stopping = true;
  const start = Date.now();
  while (inFlight > 0 && Date.now() - start < 25_000) {
    await sleep(200);
  }
}

