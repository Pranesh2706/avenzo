import type { Request } from 'express';
import type { CreateAdminInput, Permission, RoleSummary, UpdateAdminInput } from '@avenzo/shared';
import { prisma } from '../../lib/prisma.js';
import { hashPassword } from '../../lib/crypto.js';
import { endAllSessions } from '../../lib/sessions.js';
import { logActivity } from '../../lib/activity.js';
import { AppError } from '../../utils/AppError.js';
import { Prisma } from '../../generated/prisma/client.js';
import { toAdminListItem } from './admin.mapper.js';
import type { AuthedAdmin } from '../../middleware/auth.js';

export async function listAdmins() {
  const rows = await prisma.adminUser.findMany({
    include: { role: true },
    orderBy: { createdAt: 'asc' },
  });
  return rows.map(toAdminListItem);
}

export async function listRoles(): Promise<RoleSummary[]> {
  const roles = await prisma.role.findMany({
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { admins: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isSystem: r.isSystem,
    permissions: r.permissions.map((rp) => rp.permission.key as Permission).sort(),
    adminCount: r._count.admins,
  }));
}

export async function createAdmin(actor: AuthedAdmin, input: CreateAdminInput, req: Request) {
  const role = await prisma.role.findUnique({ where: { id: input.roleId } });
  if (!role) throw AppError.badRequest('Choose a valid role');
  try {
    const admin = await prisma.adminUser.create({
      data: {
        name: input.name,
        email: input.email,
        roleId: role.id,
        passwordHash: await hashPassword(input.password),
      },
      include: { role: true },
    });
    await logActivity(req, {
      adminId: actor.id,
      action: 'admin.created',
      entityType: 'admin',
      entityId: admin.id,
      after: { name: admin.name, email: admin.email, role: role.name },
    });
    return toAdminListItem(admin);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw AppError.conflict('An admin with this email already exists');
    }
    throw err;
  }
}

async function activeOwnerCount(excludeId: string) {
  return prisma.adminUser.count({
    where: { isActive: true, role: { name: 'Owner' }, id: { not: excludeId } },
  });
}

export async function updateAdmin(
  actor: AuthedAdmin,
  id: string,
  input: UpdateAdminInput,
  req: Request,
) {
  const existing = await prisma.adminUser.findUnique({ where: { id }, include: { role: true } });
  if (!existing) throw AppError.notFound('Admin');

  if (
    id === actor.id &&
    (input.isActive === false || (input.roleId && input.roleId !== existing.roleId))
  ) {
    throw AppError.badRequest('You cannot change your own role or deactivate yourself');
  }

  let newRoleName = existing.role.name;
  if (input.roleId && input.roleId !== existing.roleId) {
    const role = await prisma.role.findUnique({ where: { id: input.roleId } });
    if (!role) throw AppError.badRequest('Choose a valid role');
    newRoleName = role.name;
  }

  const losesOwner =
    existing.role.name === 'Owner' &&
    existing.isActive &&
    (newRoleName !== 'Owner' || input.isActive === false);
  if (losesOwner && (await activeOwnerCount(id)) === 0) {
    throw AppError.badRequest('The store needs at least one active Owner');
  }

  const updated = await prisma.adminUser.update({
    where: { id },
    data: input,
    include: { role: true },
  });
  if (input.isActive === false || newRoleName !== existing.role.name)
    await endAllSessions('admin', id);

  await logActivity(req, {
    adminId: actor.id,
    action: 'admin.updated',
    entityType: 'admin',
    entityId: id,
    before: { name: existing.name, role: existing.role.name, isActive: existing.isActive },
    after: { name: updated.name, role: updated.role.name, isActive: updated.isActive },
  });
  return toAdminListItem(updated);
}

export async function listActivity(page: number, limit: number) {
  const [rows, total] = await prisma.$transaction([
    prisma.activityLog.findMany({
      include: { admin: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.activityLog.count(),
  ]);
  return {
    data: rows.map((r) => ({
      id: r.id,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      admin: r.admin,
      ip: r.ip,
      createdAt: r.createdAt.toISOString(),
    })),
    meta: { page, limit, total },
  };
}
