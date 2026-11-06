// scripts/backup-db.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { MongoClient } from 'mongodb';

const gzip = promisify(zlib.gzip);

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const MONGO_DB = process.env.MONGODB_DB || 'selflibrary';
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), '.backups');

const COLLECTIONS = [
  'users',
  'libraries',
  'documents',
  'chunks',
  'conversations',
  'messages',
  'tests',
  'testAttempts',
  'generatedNotes',
  'usageEvents',
  'auditLogs',
];

async function runBackup() {
  console.log(`[Backup] Starting MongoDB backup for database: ${MONGO_DB}`);
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db(MONGO_DB);

  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupData = {
    metadata: {
      timestamp,
      database: MONGO_DB,
      version: '0.1.0',
    },
    collections: {},
  };

  for (const collName of COLLECTIONS) {
    const docs = await db.collection(collName).find({}).toArray();
    backupData.collections[collName] = docs;
    console.log(`[Backup] Dumped ${docs.length} documents from ${collName}`);
  }

  const jsonStr = JSON.stringify(backupData);
  const compressed = await gzip(Buffer.from(jsonStr, 'utf8'));

  const backupFilePath = path.join(BACKUP_DIR, `backup-${MONGO_DB}-${timestamp}.json.gz`);
  await fs.writeFile(backupFilePath, compressed);

  console.log(`[Backup] Backup completed successfully: ${backupFilePath} (${(compressed.length / 1024).toFixed(1)} KB)`);
  await client.close();
}

runBackup().catch((err) => {
  console.error('[Backup Error]', err);
  process.exit(1);
});

