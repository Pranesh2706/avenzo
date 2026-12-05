import type { Request } from 'express';
import { prisma } from './prisma.js';
import type { Prisma } from '../generated/prisma/client.js';

interface ActivityInput {
  adminId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
}

/** Records who did what in the admin panel. Failures are logged, never thrown. */
export async function logActivity(req: Request, input: ActivityInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        ...input,
        ip: req.ip ?? null,
        userAgent: req.get('user-agent')?.slice(0, 300) ?? null,
      },
    });
  } catch (err) {
    req.log?.error({ err }, 'Failed to write activity log');
  }
}
