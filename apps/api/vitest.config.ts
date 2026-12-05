import os from 'node:os';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Integration tests use a separate database so your development data is never touched.
// It is created automatically on first run (the avenzo user needs CREATEDB, see README).
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://avenzo:avenzo@localhost:5432/avenzo_test';

export default defineConfig({
  resolve: { conditions: ['development'] },
  test: {
    environment: 'node',
    globalSetup: ['./src/test/global-setup.ts'],
    // Integration test files share one database, so they run one at a time.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    provide: { testDatabaseUrl: TEST_DATABASE_URL },
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL: TEST_DATABASE_URL,
      CORS_ORIGINS: 'http://localhost:5173',
      UPLOAD_DIR: path.join(os.tmpdir(), 'avenzo-test-uploads'),
      JWT_ACCESS_SECRET: 'test-access-secret-that-is-long-enough-123',
      JWT_REFRESH_SECRET: 'test-refresh-secret-that-is-long-enough-12',
      ADMIN_JWT_ACCESS_SECRET: 'test-admin-access-secret-long-enough-1234',
      ADMIN_JWT_REFRESH_SECRET: 'test-admin-refresh-secret-long-enough-123',
    },
  },
});
