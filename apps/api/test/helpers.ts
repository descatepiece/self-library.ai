import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, Db } from 'mongodb';
import { buildApp } from '../src/app';
import { ensureIndexes } from '../src/lib/mongo';
import { MemoryStorageProvider } from '../src/providers/storage';

export async function startTestDb() {
  const mongod = await MongoMemoryServer.create();
  const client = new MongoClient(mongod.getUri());
  await client.connect();
  const db = client.db('testdb');
  await ensureIndexes(db);
  return { mongod, client, db };
}

export async function startTestApp(db: Db, storage = new MemoryStorageProvider()) {
  const app = await buildApp({ db, storage, logger: false });
  await app.ready();
  return { app, storage };
}

export async function signUp(app: Awaited<ReturnType<typeof startTestApp>>['app'], email = 'a@test.com') {
  const res = await app.inject({
    method: 'POST',
    url: '/v1/auth/signup',
    payload: {
      email,
      password: 'password1',
      name: 'Aarav',
      isMinor: false,
    },
  });
  return res;
}
