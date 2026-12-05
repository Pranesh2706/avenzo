import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx --conditions=development prisma/seed.ts',
  },
  datasource: {
    // `prisma generate` needs no database, so a missing URL only fails commands that connect.
    url: process.env.DATABASE_URL ?? '',
  },
});
