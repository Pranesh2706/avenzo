import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { prisma } from './prisma.js';
import { randomToken, sha256 } from './crypto.js';
import { sessionDays } from './cookies.js';
import type { Audience } from './jwt.js';
import { AppError } from '../utils/AppError.js';

/**
 * Refresh-token sessions with rotation and reuse detection.
 *
 * Every refresh swaps the old token for a new one in the same "family".
 * If an already-used token shows up again (for example, a stolen cookie),
 * the whole family is revoked and everyone using it must sign in again.
 * A short grace window lets two tabs refresh at the same moment safely.
 */

const REUSE_GRACE_MS = 30_000;

interface StoredToken {
  id: string;
  ownerId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedBy: string | null;
}

interface TokenStore {
  create(data: {
    ownerId: string;
    tokenHash: string;
    familyId: string;
    expiresAt: Date;
    userAgent?: string;
    ip?: string;
  }): Promise<{ id: string }>;
  findByHash(tokenHash: string): Promise<StoredToken | null>;
  markRotated(id: string, replacedBy: string): Promise<void>;
  revokeFamily(familyId: string): Promise<void>;
  revokeAllForOwner(ownerId: string): Promise<void>;
  revokeByHash(tokenHash: string): Promise<void>;
  hasActiveToken(familyId: string): Promise<boolean>;
}

const stores: Record<Audience, TokenStore> = {
  customer: {
    create: ({ ownerId, ...data }) =>
      prisma.refreshToken.create({ data: { ...data, userId: ownerId }, select: { id: true } }),
    findByHash: async (tokenHash) => {
      const t = await prisma.refreshToken.findUnique({ where: { tokenHash } });
      return (
        t && {
          id: t.id,
          ownerId: t.userId,
          familyId: t.familyId,
          expiresAt: t.expiresAt,
          revokedAt: t.revokedAt,
          replacedBy: t.replacedBy,
        }
      );
    },
    markRotated: async (id, replacedBy) => {
      await prisma.refreshToken.update({
        where: { id },
        data: { revokedAt: new Date(), replacedBy },
      });
    },
    revokeFamily: async (familyId) => {
      await prisma.refreshToken.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
    revokeAllForOwner: async (userId) => {
      await prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
    revokeByHash: async (tokenHash) => {
      await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
    hasActiveToken: async (familyId) =>
      (await prisma.refreshToken.count({
        where: { familyId, revokedAt: null, expiresAt: { gt: new Date() } },
      })) > 0,
  },
  admin: {
    create: ({ ownerId, ...data }) =>
      prisma.adminRefreshToken.create({
        data: { ...data, adminId: ownerId },
        select: { id: true },
      }),
    findByHash: async (tokenHash) => {
      const t = await prisma.adminRefreshToken.findUnique({ where: { tokenHash } });
      return (
        t && {
          id: t.id,
          ownerId: t.adminId,
          familyId: t.familyId,
          expiresAt: t.expiresAt,
          revokedAt: t.revokedAt,
          replacedBy: t.replacedBy,
        }
      );
    },
    markRotated: async (id, replacedBy) => {
      await prisma.adminRefreshToken.update({
        where: { id },
        data: { revokedAt: new Date(), replacedBy },
      });
    },
    revokeFamily: async (familyId) => {
      await prisma.adminRefreshToken.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
    revokeAllForOwner: async (adminId) => {
      await prisma.adminRefreshToken.updateMany({
        where: { adminId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
    revokeByHash: async (tokenHash) => {
      await prisma.adminRefreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
    hasActiveToken: async (familyId) =>
      (await prisma.adminRefreshToken.count({
        where: { familyId, revokedAt: null, expiresAt: { gt: new Date() } },
      })) > 0,
  },
};

export interface IssuedSession {
  refreshToken: string;
  expiresAt: Date;
  id: string;
}

function clientMeta(req: Request) {
  return {
    userAgent: req.get('user-agent')?.slice(0, 300),
    ip: req.ip,
  };
}

/** Starts a new session (new family) after a successful login. */
export async function startSession(
  aud: Audience,
  ownerId: string,
  req: Request,
  familyId: string = randomUUID(),
): Promise<IssuedSession> {
  const refreshToken = randomToken();
  const expiresAt = new Date(Date.now() + sessionDays(aud) * 86_400_000);
  const { id } = await stores[aud].create({
    ownerId,
    tokenHash: sha256(refreshToken),
    familyId,
    expiresAt,
    ...clientMeta(req),
  });
  return { refreshToken, expiresAt, id };
}

/** Swaps a refresh token for a new one. Returns the owner id and the new session. */
export async function rotateSession(aud: Audience, refreshToken: string | undefined, req: Request) {
  const invalid = () => AppError.unauthenticated('Your session has ended. Please sign in again.');
  if (!refreshToken) throw invalid();

  const store = stores[aud];
  const stored = await store.findByHash(sha256(refreshToken));
  if (!stored) throw invalid();
  if (stored.expiresAt.getTime() <= Date.now()) throw invalid();

  if (stored.revokedAt) {
    // Grace only covers a token that was rotated moments ago while its session is still live.
    // A token ended by logout, password reset or reuse detection is never accepted again.
    const withinGrace =
      stored.replacedBy !== null &&
      Date.now() - stored.revokedAt.getTime() < REUSE_GRACE_MS &&
      (await store.hasActiveToken(stored.familyId));
    if (!withinGrace) {
      await store.revokeFamily(stored.familyId);
      req.log?.warn(
        { aud, familyId: stored.familyId },
        'Refresh token reuse detected; session family revoked',
      );
      throw invalid();
    }
    const session = await startSession(aud, stored.ownerId, req, stored.familyId);
    return { ownerId: stored.ownerId, session };
  }

  const session = await startSession(aud, stored.ownerId, req, stored.familyId);
  await store.markRotated(stored.id, session.id);
  return { ownerId: stored.ownerId, session };
}

export async function endSession(aud: Audience, refreshToken: string | undefined) {
  if (refreshToken) await stores[aud].revokeByHash(sha256(refreshToken));
}

/** Signs the owner out everywhere (after a password change or reset, or deactivation). */
export async function endAllSessions(aud: Audience, ownerId: string) {
  await stores[aud].revokeAllForOwner(ownerId);
}
