import { beforeEach, describe, expect, it } from 'vitest';
import { PASSWORD, api, cookieFrom, createAdmin, resetDb, seedRoles } from '../../test/helpers.js';
import { prisma } from '../../lib/prisma.js';
import { MAX_FAILED_LOGINS } from './admin-auth.service.js';

async function login(email: string, password = PASSWORD) {
  const res = await api().post('/api/v1/admin/auth/login').send({ email, password });
  return { res, auth: `Bearer ${res.body.accessToken}`, cookie: cookieFrom(res, 'avz_admin_rt') };
}

beforeEach(async () => {
  await resetDb();
  await seedRoles();
});

describe('admin sign-in', () => {
  it('returns the profile with role permissions and logs the sign-in', async () => {
    await createAdmin('Owner');
    const { res } = await login('owner@test.local');
    expect(res.status).toBe(200);
    expect(res.body.user.role.name).toBe('Owner');
    expect(res.body.user.permissions).toContain('admins.manage');
    expect(await prisma.activityLog.count({ where: { action: 'admin.login' } })).toBe(1);
  });

  it(`locks the account after ${MAX_FAILED_LOGINS} wrong passwords`, async () => {
    await createAdmin('Owner');
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) {
      expect((await login('owner@test.local', 'Wrong12345')).res.status).toBe(401);
    }
    const locked = await login('owner@test.local');
    expect(locked.res.status).toBe(403);
    expect(locked.res.body.error.message).toMatch(/locked/);
  });

  it('keeps customer and admin tokens apart', async () => {
    const customer = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Asha', email: 'asha@example.com', password: 'Weave2026' });
    const res = await api()
      .get('/api/v1/admin/me')
      .set('Authorization', `Bearer ${customer.body.accessToken}`);
    expect(res.status).toBe(401);
  });
});

describe('permissions', () => {
  it('lets Support work orders but not manage the team', async () => {
    await createAdmin('Support');
    const { auth, res } = await login('support@test.local');
    expect(res.body.user.permissions).not.toContain('admins.manage');
    expect((await api().get('/api/v1/admin/admins').set('Authorization', auth)).status).toBe(403);
    expect((await api().get('/api/v1/admin/me').set('Authorization', auth)).status).toBe(200);
  });
});

describe('team management', () => {
  it('lets the owner add an admin, who can then sign in', async () => {
    await createAdmin('Owner');
    const { auth } = await login('owner@test.local');
    const roles = await api().get('/api/v1/admin/roles').set('Authorization', auth);
    const inventory = roles.body.find((r: { name: string }) => r.name === 'Inventory');
    const created = await api().post('/api/v1/admin/admins').set('Authorization', auth).send({
      name: 'Meera',
      email: 'meera@test.local',
      password: 'Stock2026x',
      roleId: inventory.id,
    });
    expect(created.status).toBe(201);
    expect((await login('meera@test.local', 'Stock2026x')).res.status).toBe(200);
    const dup = await api().post('/api/v1/admin/admins').set('Authorization', auth).send({
      name: 'Meera',
      email: 'meera@test.local',
      password: 'Stock2026x',
      roleId: inventory.id,
    });
    expect(dup.status).toBe(409);
  });

  it('stops an admin from deactivating themselves', async () => {
    const owner = await createAdmin('Owner');
    const { auth } = await login('owner@test.local');
    const res = await api()
      .patch(`/api/v1/admin/admins/${owner.id}`)
      .set('Authorization', auth)
      .send({ isActive: false });
    expect(res.status).toBe(400);
  });

  it('keeps at least one active Owner', async () => {
    const owner = await createAdmin('Owner');
    // A custom role that can manage the team but is not Owner.
    const manage = await prisma.permission.findUniqueOrThrow({ where: { key: 'admins.manage' } });
    await prisma.role.create({
      data: { name: 'Team Lead', permissions: { create: [{ permissionId: manage.id }] } },
    });
    await createAdmin('Team Lead', 'lead@test.local');
    const { auth } = await login('lead@test.local');
    const viewer = await prisma.role.findUniqueOrThrow({ where: { name: 'Viewer' } });

    const deactivate = await api()
      .patch(`/api/v1/admin/admins/${owner.id}`)
      .set('Authorization', auth)
      .send({ isActive: false });
    expect(deactivate.status).toBe(400);
    expect(deactivate.body.error.message).toMatch(/at least one active Owner/);
    const demote = await api()
      .patch(`/api/v1/admin/admins/${owner.id}`)
      .set('Authorization', auth)
      .send({ roleId: viewer.id });
    expect(demote.status).toBe(400);

    await createAdmin('Owner', 'second-owner@test.local');
    expect(
      (
        await api()
          .patch(`/api/v1/admin/admins/${owner.id}`)
          .set('Authorization', auth)
          .send({ isActive: false })
      ).status,
    ).toBe(200);
  });

  it('ends a deactivated admin’s sessions immediately', async () => {
    await createAdmin('Owner');
    const staff = await createAdmin('Support');
    const owner = await login('owner@test.local');
    const support = await login('support@test.local');
    await api()
      .patch(`/api/v1/admin/admins/${staff.id}`)
      .set('Authorization', owner.auth)
      .send({ isActive: false })
      .expect(200);
    expect((await api().get('/api/v1/admin/me').set('Authorization', support.auth)).status).toBe(
      401,
    );
    expect(
      (await api().post('/api/v1/admin/auth/refresh').set('Cookie', support.cookie!)).status,
    ).toBe(401);
  });

  it('records team changes in the activity log', async () => {
    await createAdmin('Owner');
    const staff = await createAdmin('Support');
    const { auth } = await login('owner@test.local');
    await api()
      .patch(`/api/v1/admin/admins/${staff.id}`)
      .set('Authorization', auth)
      .send({ name: 'Support Lead' });
    const logs = await api().get('/api/v1/admin/activity-logs').set('Authorization', auth);
    expect(logs.body.data.map((l: { action: string }) => l.action)).toEqual(
      expect.arrayContaining(['admin.updated', 'admin.login']),
    );
    expect(logs.body.meta.total).toBeGreaterThanOrEqual(2);
  });
});
