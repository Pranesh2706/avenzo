import type { Request } from 'express';
import type { ChangePasswordInput, LoginInput } from '@avenzo/shared';
import { prisma } from '../../lib/prisma.js';
import { burnPasswordCheck, hashPassword, verifyPassword } from '../../lib/crypto.js';
import { signAccessToken } from '../../lib/jwt.js';
import { endAllSessions, rotateSession, startSession } from '../../lib/sessions.js';
import { logActivity } from '../../lib/activity.js';
import { AppError } from '../../utils/AppError.js';
import { adminWithRole, toAdminProfile } from './admin.mapper.js';

export const MAX_FAILED_LOGINS = 10;
export const LOCK_MINUTES = 15;

const wrongCredentials = () => AppError.unauthenticated('Email or password is incorrect');

async function issue(adminId: string, req: Request) {
  const admin = await prisma.adminUser.findUniqueOrThrow({
    where: { id: adminId },
    include: adminWithRole,
  });
  return {
    user: toAdminProfile(admin),
    session: await startSession('admin', adminId, req),
    access: signAccessToken('admin', adminId),
  };
}

export async function login(input: LoginInput, req: Request) {
  const admin = await prisma.adminUser.findUnique({ where: { email: input.email } });
  if (!admin) {
    await burnPasswordCheck(input.password);
    throw wrongCredentials();
  }

  if (admin.lockedUntil && admin.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.ceil((admin.lockedUntil.getTime() - Date.now()) / 60_000);
    throw AppError.forbidden(
      `Too many failed attempts. This account is locked for ${minutes} more minute${minutes === 1 ? '' : 's'}.`,
    );
  }

  if (!(await verifyPassword(admin.passwordHash, input.password))) {
    const failed = admin.failedLogins + 1;
    const lock = failed >= MAX_FAILED_LOGINS;
    await prisma.adminUser.update({
      where: { id: admin.id },
      data: lock
        ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
        : { failedLogins: failed },
    });
    await logActivity(req, {
      adminId: admin.id,
      action: lock ? 'admin.locked' : 'admin.login_failed',
      entityType: 'admin',
      entityId: admin.id,
    });
    throw wrongCredentials();
  }

  if (!admin.isActive) throw AppError.forbidden('This admin account has been deactivated.');

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  await logActivity(req, {
    adminId: admin.id,
    action: 'admin.login',
    entityType: 'admin',
    entityId: admin.id,
  });
  return issue(admin.id, req);
}

export async function refresh(refreshToken: string | undefined, req: Request) {
  const { ownerId, session } = await rotateSession('admin', refreshToken, req);
  const admin = await prisma.adminUser.findUnique({
    where: { id: ownerId },
    include: adminWithRole,
  });
  if (!admin || !admin.isActive) throw AppError.unauthenticated('Your admin access has ended.');
  return { user: toAdminProfile(admin), session, access: signAccessToken('admin', admin.id) };
}

export async function getProfile(adminId: string) {
  return toAdminProfile(
    await prisma.adminUser.findUniqueOrThrow({ where: { id: adminId }, include: adminWithRole }),
  );
}

export async function updateProfile(adminId: string, name: string) {
  return toAdminProfile(
    await prisma.adminUser.update({
      where: { id: adminId },
      data: { name },
      include: adminWithRole,
    }),
  );
}

export async function changePassword(adminId: string, input: ChangePasswordInput, req: Request) {
  const admin = await prisma.adminUser.findUniqueOrThrow({ where: { id: adminId } });
  if (!(await verifyPassword(admin.passwordHash, input.currentPassword))) {
    throw AppError.badRequest('Current password is incorrect', [
      { path: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }
  await prisma.adminUser.update({
    where: { id: adminId },
    data: { passwordHash: await hashPassword(input.newPassword) },
  });
  await endAllSessions('admin', adminId);
  await logActivity(req, {
    adminId,
    action: 'admin.password_changed',
    entityType: 'admin',
    entityId: adminId,
  });
  return issue(adminId, req);
}
