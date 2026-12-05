import type { AdminListItem, AdminProfile, Permission } from '@avenzo/shared';
import type { Prisma } from '../../generated/prisma/client.js';

export const adminWithRole = {
  role: { include: { permissions: { include: { permission: true } } } },
} satisfies Prisma.AdminUserInclude;

type AdminWithRole = Prisma.AdminUserGetPayload<{ include: typeof adminWithRole }>;
type AdminWithRoleName = Prisma.AdminUserGetPayload<{ include: { role: true } }>;

export function toAdminProfile(a: AdminWithRole): AdminProfile {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    avatarUrl: a.avatarUrl,
    role: { id: a.role.id, name: a.role.name },
    permissions: a.role.permissions.map((rp) => rp.permission.key as Permission).sort(),
    lastLoginAt: a.lastLoginAt?.toISOString() ?? null,
  };
}

export function toAdminListItem(a: AdminWithRoleName): AdminListItem {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    isActive: a.isActive,
    role: { id: a.role.id, name: a.role.name },
    lastLoginAt: a.lastLoginAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  };
}
