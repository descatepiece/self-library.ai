import crypto from 'crypto';
import { appConfig } from '../lib/config';
import { closeMongo, connectMongo } from '../lib/mongo';
import { createLogger } from '../lib/logger';
import { getEmbeddingProvider } from '../providers/embedding';
import { getOcrProvider } from '../providers/ocr';
import { getMalwareScanner } from '../providers/scanner';
import { getStorageProvider } from '../providers/storage';
import { ChunksRepository } from '../repositories/chunks.repo';
import { DocumentsRepository } from '../repositories/documents.repo';
import { JobsRepository } from '../repositories/jobs.repo';
import { runIngestJob } from '../services/ingest';
import { AppError } from '../lib/errors';

const log = createLogger('worker');
const workerId = `worker-${crypto.randomBytes(4).toString('hex')}`;
const POLL_MS = 1500;

let stopping = false;
let inFlight = 0;

async function processLoop(): Promise<void> {
  const db = await connectMongo();
  const jobs = JobsRepository.fromDb(db);
  const storage = getStorageProvider();
  const scanner = getMalwareScanner();
  const ocr = getOcrProvider();
  const embedder = getEmbeddingProvider();
  const ocrLanguages = appConfig.ocrLangs.split(/[+,]/).map((s) => s.trim()).filter(Boolean);

  log.info({ workerId }, 'Worker started');

  while (!stopping) {
    const job = await jobs.claimNext(workerId);
    if (!job) {
      await sleep(POLL_MS);
      continue;
    }

    inFlight += 1;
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
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown';
      const code = err instanceof AppError ? err.code : 'INTERNAL';
      const retry = job.attempts < job.maxAttempts && code !== 'UNSAFE_FILE' && code !== 'UNSUPPORTED';
      log.warn({ err, jobId: job._id.toHexString(), retry }, 'Job failed');
      await jobs.markFailed(job._id, message, retry);
    } finally {
      clearInterval(heartbeat);
      inFlight -= 1;
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function shutdown(): Promise<void> {
  stopping = true;
  log.info('SIGTERM received, draining jobs');
  const start = Date.now();
  while (inFlight > 0 && Date.now() - start < 25_000) {
    await sleep(200);
  }
  await getOcrProvider().terminate().catch(() => undefined);
  await closeMongo();
  process.exit(0);
}

process.on('SIGTERM', () => {
  void shutdown();
});
process.on('SIGINT', () => {
  void shutdown();
});

processLoop().catch((err) => {
  log.error({ err }, 'Worker crashed');
  process.exit(1);
});
