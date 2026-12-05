import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MailMessage } from '../../integrations/mailer.js';

const sent: MailMessage[] = [];
vi.mock('../../integrations/mailer.js', () => ({
  sendMail: async (m: MailMessage) => {
    sent.push(m);
  },
}));

const { api, cookieFrom, resetDb, setCookieHeader } = await import('../../test/helpers.js');
const { prisma } = await import('../../lib/prisma.js');

const asha = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'Weave2026' };

async function register() {
  const res = await api().post('/api/v1/auth/register').send(asha);
  return { res, token: res.body.accessToken as string, cookie: cookieFrom(res, 'avz_rt')! };
}

beforeEach(async () => {
  sent.length = 0;
  await resetDb();
});

describe('customer registration and login', () => {
  it('registers, lowercases the email and sets a locked-down refresh cookie', async () => {
    const { res } = await register();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com' });
    expect(res.body.user.passwordHash).toBeUndefined();
    const header = setCookieHeader(res, 'avz_rt')!;
    expect(header).toMatch(/HttpOnly/);
    expect(header).toMatch(/SameSite=Strict/);
    expect(header).toMatch(/Path=\/api\/v1\/auth/);
  });

  it('stores only a hash of the password and refresh token', async () => {
    const { cookie } = await register();
    const user = await prisma.user.findFirstOrThrow();
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    const stored = await prisma.refreshToken.findFirstOrThrow();
    expect(cookie).not.toContain(stored.tokenHash);
  });

  it('rejects a duplicate email with 409', async () => {
    await register();
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ ...asha, email: 'asha@example.com' });
    expect(res.status).toBe(409);
  });

  it('rejects weak passwords with field errors', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ ...asha, password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.some((d: { path: string }) => d.path === 'password')).toBe(true);
  });

  it('gives the same message for a wrong password and an unknown email', async () => {
    await register();
    const wrong = await api()
      .post('/api/v1/auth/login')
      .send({ email: asha.email, password: 'Nope12345' });
    const unknown = await api()
      .post('/api/v1/auth/login')
      .send({ email: 'ghost@example.com', password: 'Nope12345' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('blocks a blocked customer from signing in', async () => {
    await register();
    await prisma.user.updateMany({ data: { status: 'blocked' } });
    const res = await api().post('/api/v1/auth/login').send(asha);
    expect(res.status).toBe(403);
  });
});

describe('sessions', () => {
  it('protects /me with the access token', async () => {
    const { token } = await register();
    expect((await api().get('/api/v1/me')).status).toBe(401);
    expect((await api().get('/api/v1/me').set('Authorization', 'Bearer nonsense')).status).toBe(
      401,
    );
    const me = await api().get('/api/v1/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('asha@example.com');
  });

  it('rotates the refresh cookie on every refresh', async () => {
    const { cookie } = await register();
    const res = await api().post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(cookieFrom(res, 'avz_rt')).not.toBe(cookie);
  });

  it('revokes the whole session family when an old token is replayed', async () => {
    const { cookie: first } = await register();
    const rotated = await api().post('/api/v1/auth/refresh').set('Cookie', first);
    const second = cookieFrom(rotated, 'avz_rt')!;
    // Pretend the first token was used long ago, outside the two-tab grace window.
    await prisma.refreshToken.updateMany({
      where: { revokedAt: { not: null } },
      data: { revokedAt: new Date(Date.now() - 60_000) },
    });

    expect((await api().post('/api/v1/auth/refresh').set('Cookie', first)).status).toBe(401);
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', second)).status).toBe(401);
  });

  it('allows two tabs to refresh at the same moment', async () => {
    const { cookie } = await register();
    const [a, b] = await Promise.all([
      api().post('/api/v1/auth/refresh').set('Cookie', cookie),
      api().post('/api/v1/auth/refresh').set('Cookie', cookie),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
  });

  it('ends the session on logout', async () => {
    const { cookie } = await register();
    const out = await api().post('/api/v1/auth/logout').set('Cookie', cookie);
    expect(out.status).toBe(204);
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', cookie)).status).toBe(401);
  });

  it('rejects an admin token on customer routes', async () => {
    const { signAccessToken } = await import('../../lib/jwt.js');
    const user = (await register()).res.body.user;
    const adminToken = signAccessToken('admin', user.id).token;
    expect(
      (await api().get('/api/v1/me').set('Authorization', `Bearer ${adminToken}`)).status,
    ).toBe(401);
  });
});

describe('password reset', () => {
  it('emails a one-time link that resets the password and signs out everywhere', async () => {
    const { cookie } = await register();
    const res = await api().post('/api/v1/auth/forgot-password').send({ email: asha.email });
    expect(res.status).toBe(202);
    const token = /token=([\w-]+)/.exec(sent[0]!.text)![1]!;

    const reset = await api()
      .post('/api/v1/auth/reset-password')
      .send({ token, password: 'NewWeave2027' });
    expect(reset.status).toBe(200);
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', cookie)).status).toBe(401);
    expect(
      (await api().post('/api/v1/auth/login').send({ email: asha.email, password: 'NewWeave2027' }))
        .status,
    ).toBe(200);
    expect(
      (await api().post('/api/v1/auth/reset-password').send({ token, password: 'Another2028' }))
        .status,
    ).toBe(400);
  });

  it('answers the same way for unknown emails and sends nothing', async () => {
    const res = await api()
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'ghost@example.com' });
    expect(res.status).toBe(202);
    expect(sent).toHaveLength(0);
  });
});
