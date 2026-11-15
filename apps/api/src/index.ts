import { config } from 'dotenv';
config();

import { appConfig } from './lib/config';
import { connectMongo, closeMongo } from './lib/mongo';
import { getStorageProvider } from './providers/storage';
import { buildApp } from './app';
import { logger } from './lib/logger';
import { startEmbeddedWorker, stopEmbeddedWorker } from './jobs/embedded-worker';

async function main() {
  const db = await connectMongo();
  const server = await buildApp({
    db,
    storage: getStorageProvider(),
    logger: true,
  });

  // Start the ingest worker in-process so uploaded PDFs are processed
  // even on single-dyno hosting (Render free tier).
  startEmbeddedWorker(db);

  const shutdown = async () => {
    await stopEmbeddedWorker();
    await server.close();
    await closeMongo();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());

  await server.listen({ port: appConfig.port, host: '0.0.0.0' });
  logger.info({ port: appConfig.port }, 'API listening');
}

main().catch((err) => {
  logger.error({ err }, 'Failed to start API');
  process.exit(1);
});
