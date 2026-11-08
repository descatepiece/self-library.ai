import { MongoClient, Db } from 'mongodb';
import { appConfig } from './config';
import { logger } from './logger';
import { ensureAtlasSearchIndexes } from './atlasIndexes';

let client: MongoClient | null = null;
let db: Db | null = null;

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 2000;

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function ensureIndexes(database: Db): Promise<void> {
  await database.collection('users').createIndex({ email: 1 }, { unique: true });
  await database.collection('libraries').createIndex({ ownerId: 1, updatedAt: -1 });
  await database.collection('documents').createIndex({ ownerId: 1, libraryId: 1 });
  await database.collection('documents').createIndex({ storageKey: 1 }, { unique: true });
  await database.collection('documents').createIndex({ libraryId: 1, sha256: 1 }, { unique: true, sparse: true });
  await database.collection('chunks').createIndex({ documentId: 1, chunkIndex: 1 }, { unique: true });
  await database.collection('chunks').createIndex({ ownerId: 1, libraryId: 1, documentId: 1 });
  await database.collection('jobs').createIndex({ status: 1, leaseUntil: 1, createdAt: 1 });
  await database.collection('auditLogs').createIndex({ ownerId: 1, createdAt: -1 });
  await database.collection('auditLogs').createIndex({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 3600 });
  await database.collection('otps').createIndex({ email: 1 });
  await database.collection('otps').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await database.collection('conversations').createIndex({ ownerId: 1, updatedAt: -1 });
  await database.collection('conversations').createIndex({ ownerId: 1, libraryId: 1 });
  await database.collection('messages').createIndex({ ownerId: 1, conversationId: 1, createdAt: 1 });
  await database.collection('usageEvents').createIndex({ ownerId: 1, createdAt: -1 });
  await database.collection('usageEvents').createIndex({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 3600 });
  await database.collection('tests').createIndex({ ownerId: 1, libraryId: 1, createdAt: -1 });
  await database.collection('testAttempts').createIndex({ ownerId: 1, testId: 1 });
  await database.collection('generatedNotes').createIndex({ ownerId: 1, libraryId: 1, createdAt: -1 });
  await database.collection('payments').createIndex({ ownerId: 1, createdAt: -1 });
  await database.collection('payments').createIndex({ orderId: 1 }, { unique: true, sparse: true });

  await ensureAtlasSearchIndexes(database.collection('chunks'));
}

export async function connectMongo(): Promise<Db> {
  if (db) return db;

  const isLocalhost = appConfig.mongoUri.includes('localhost') || appConfig.mongoUri.includes('127.0.0.1');
  const isCloudDeploy = !!process.env.RENDER || appConfig.nodeEnv === 'production';

  if (isLocalhost && isCloudDeploy) {
    logger.error(
      '❌ [CONFIGURATION ERROR] MONGODB_URI is pointing to localhost in a production/Render deployment! ' +
      'Please add the MONGODB_URI environment variable in your Render Dashboard to your MongoDB Atlas connection string (mongodb+srv://...).'
    );
  }

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      logger.info({ attempt }, 'Connecting to MongoDB...');
      client = new MongoClient(appConfig.mongoUri, {
        maxPoolSize: 20,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 10_000,
        connectTimeoutMS: 10_000,
        family: 4,
      });
      await client.connect();
      db = client.db(appConfig.mongoDb);
      await db.command({ ping: 1 });
      await ensureIndexes(db);
      logger.info('Connected to MongoDB');
      return db;
    } catch (err) {
      lastError = err as Error;
      if (lastError.message?.includes('SSL alert number 80') || lastError.message?.includes('tlsv1 alert internal error')) {
        logger.error(
          '❌ [MONGODB ATLAS FIREWALL ALERT] MongoDB Atlas rejected the TLS handshake with SSL Alert 80. ' +
          'This almost always means the client IP is not whitelisted in MongoDB Atlas Network Access! ' +
          'Please ensure 0.0.0.0/0 (Allow Access from Anywhere) is ACTIVE in MongoDB Atlas -> Security -> Network Access, and that your Atlas cluster is not paused.'
        );
      }
      logger.warn({ attempt, err }, 'MongoDB connection attempt failed');
      if (attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY_MS * attempt);
      }
    }
  }

  throw new Error(`Failed to connect to MongoDB after ${MAX_RETRIES} attempts: ${lastError?.message}`);
}

export function getDb(): Db {
  if (!db) {
    throw new Error('MongoDB not connected. Call connectMongo() first.');
  }
  return db;
}

export function getClient(): MongoClient {
  if (!client) {
    throw new Error('MongoDB client not initialized.');
  }
  return client;
}

export function setDb(database: Db, mongoClient?: MongoClient): void {
  db = database;
  if (mongoClient) client = mongoClient;
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    logger.info('MongoDB connection closed');
  }
}
