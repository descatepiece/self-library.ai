import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    env: {
      NODE_ENV: 'test',
      AUTH_SECRET: 'test-secret-test-secret-test-secret',
      MONGODB_URI: 'mongodb://127.0.0.1:27017',
      MONGODB_DB: 'selflibrary_test',
      EMBEDDING_PROVIDER: 'fake',
      STORAGE_PROVIDER: 'memory',
      CLAMAV_ENABLED: 'false',
      APP_ORIGIN: 'http://localhost:3000',
      API_ORIGIN: 'http://localhost:3001',
    },
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
