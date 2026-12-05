import { Router } from 'express';
import type { HealthResponse } from '@avenzo/shared';
import { prisma } from '../../lib/prisma.js';

const startedAt = Date.now();
export const healthRouter = Router();

/** GET /api/v1/health: is the API up, and can it reach the database? */
healthRouter.get('/', async (_req, res) => {
  let database: HealthResponse['database'] = 'up';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = 'down';
  }
  const body: HealthResponse = {
    status: database === 'up' ? 'ok' : 'degraded',
    version: process.env.npm_package_version ?? '0.1.0',
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    database,
  };
  res.status(database === 'up' ? 200 : 503).json(body);
});
