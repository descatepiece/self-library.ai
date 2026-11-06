// scripts/restore-db.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { MongoClient } from 'mongodb';

const gunzip = promisify(zlib.gunzip);

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const TARGET_DB = process.env.RESTORE_DB || process.env.MONGODB_DB || 'selflibrary_restored';

const backupFile = process.argv[2];

if (!backupFile) {
  console.error('Usage: node scripts/restore-db.mjs <path-to-backup.json.gz>');
  process.exit(1);
}

async function runRestore() {
  console.log(`[Restore] Reading backup file: ${backupFile}`);
  const compressed = await fs.readFile(backupFile);
  const decompressed = await gunzip(compressed);
  const backupData = JSON.parse(decompressed.toString('utf8'));

  console.log(`[Restore] Backup metadata:`, backupData.metadata);
  console.log(`[Restore] Target database: ${TARGET_DB}`);

  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db(TARGET_DB);

  for (const [collName, docs] of Object.entries(backupData.collections)) {
    if (Array.isArray(docs) && docs.length > 0) {
      await db.collection(collName).deleteMany({});
      const result = await db.collection(collName).insertMany(docs);
      console.log(`[Restore] Restored ${result.insertedCount} documents into collection: ${collName}`);
    } else {
      console.log(`[Restore] Collection ${collName} is empty in backup, skipped`);
    }
  }

  console.log(`[Restore] All collections restored successfully into database: ${TARGET_DB}`);
  await client.close();
}

runRestore().catch((err) => {
  console.error('[Restore Error]', err);
  process.exit(1);
});

