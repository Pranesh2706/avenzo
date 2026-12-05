import request from 'supertest';
import { DEFAULT_ROLES, PERMISSIONS } from '@avenzo/shared';
import { prisma } from '../lib/prisma.js';
import { hashPassword } from '../lib/crypto.js';
import { createApp } from '../app.js';

export const app = createApp();
export const api = () => request(app);

/** Empties every table (keeps the migration history). */
export async function resetDb() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

export async function seedRoles() {
  await prisma.permission.createMany({ data: PERMISSIONS.map((key) => ({ key })) });
  const perms = await prisma.permission.findMany();
  const byKey = new Map(perms.map((p) => [p.key, p.id]));
  for (const [name, def] of Object.entries(DEFAULT_ROLES)) {
    await prisma.role.create({
      data: {
        name,
        isSystem: true,
        permissions: { create: def.permissions.map((k) => ({ permissionId: byKey.get(k)! })) },
      },
    });
  }
}

export const PASSWORD = 'Sup3rSecret';

export async function createAdmin(
  roleName: string,
  email = `${roleName.toLowerCase()}@test.local`,
) {
  const role = await prisma.role.findUniqueOrThrow({ where: { name: roleName } });
  return prisma.adminUser.create({
    data: {
      name: `${roleName} Person`,
      email,
      roleId: role.id,
      passwordHash: await hashPassword(PASSWORD),
    },
  });
}

/** Pulls a cookie's "name=value" out of a response, for sending back on the next request. */
export function cookieFrom(res: request.Response, name: string): string | undefined {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  return raw?.find((c) => c.startsWith(`${name}=`))?.split(';')[0];
}

export function setCookieHeader(res: request.Response, name: string): string | undefined {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  return raw?.find((c) => c.startsWith(`${name}=`));
}
