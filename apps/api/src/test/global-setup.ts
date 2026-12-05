import { execSync } from 'node:child_process';
import type { TestProject } from 'vitest/node';

/** Brings the test database up to the latest migration before any test runs. */
export default function setup(project: TestProject) {
  const url = project.config.provide.testDatabaseUrl as string;
  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: url },
  });
}

declare module 'vitest' {
  export interface ProvidedContext {
    testDatabaseUrl: string;
  }
}
