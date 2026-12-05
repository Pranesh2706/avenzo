import { beforeEach, describe, expect, it } from 'vitest';
import { api, cookieFrom, resetDb } from '../../test/helpers.js';

const address = {
  fullName: 'Asha Rao',
  phone: '9876543210',
  line1: '12 Lake View Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
};

async function signUp(email = 'asha@example.com') {
  const res = await api()
    .post('/api/v1/auth/register')
    .send({ name: 'Asha Rao', email, password: 'Weave2026' });
  return { auth: `Bearer ${res.body.accessToken}`, cookie: cookieFrom(res, 'avz_rt')! };
}

beforeEach(resetDb);

describe('profile', () => {
  it('updates name and phone, and clears the phone with an empty string', async () => {
    const { auth } = await signUp();
    const res = await api()
      .patch('/api/v1/me')
      .set('Authorization', auth)
      .send({ name: 'Asha R', phone: '9876543210' });
    expect(res.body).toMatchObject({ name: 'Asha R', phone: '9876543210' });
    const cleared = await api().patch('/api/v1/me').set('Authorization', auth).send({ phone: '' });
    expect(cleared.body.phone).toBeNull();
  });

  it('changes the password only with the current one, and signs out other devices', async () => {
    const { auth, cookie } = await signUp();
    const wrong = await api()
      .patch('/api/v1/me/password')
      .set('Authorization', auth)
      .send({ currentPassword: 'Nope12345', newPassword: 'Fresh2027x' });
    expect(wrong.status).toBe(400);
    const ok = await api()
      .patch('/api/v1/me/password')
      .set('Authorization', auth)
      .send({ currentPassword: 'Weave2026', newPassword: 'Fresh2027x' });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toBeTruthy();
    expect((await api().post('/api/v1/auth/refresh').set('Cookie', cookie)).status).toBe(401);
  });
});

describe('addresses', () => {
  it('makes the first address the default and moves the default on request', async () => {
    const { auth } = await signUp();
    const a = await api().post('/api/v1/me/addresses').set('Authorization', auth).send(address);
    expect(a.status).toBe(201);
    expect(a.body.isDefault).toBe(true);
    const b = await api()
      .post('/api/v1/me/addresses')
      .set('Authorization', auth)
      .send({ ...address, city: 'Mysuru', isDefault: true });
    expect(b.body.isDefault).toBe(true);
    const list = await api().get('/api/v1/me/addresses').set('Authorization', auth);
    expect(
      list.body.map((x: { city: string; isDefault: boolean }) => [x.city, x.isDefault]),
    ).toEqual([
      ['Mysuru', true],
      ['Bengaluru', false],
    ]);
  });

  it('promotes another address when the default is deleted', async () => {
    const { auth } = await signUp();
    const a = await api().post('/api/v1/me/addresses').set('Authorization', auth).send(address);
    await api()
      .post('/api/v1/me/addresses')
      .set('Authorization', auth)
      .send({ ...address, city: 'Mysuru' });
    await api().delete(`/api/v1/me/addresses/${a.body.id}`).set('Authorization', auth).expect(204);
    const list = await api().get('/api/v1/me/addresses').set('Authorization', auth);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].isDefault).toBe(true);
  });

  it("never exposes another customer's address", async () => {
    const asha = await signUp();
    const ravi = await signUp('ravi@example.com');
    const a = await api()
      .post('/api/v1/me/addresses')
      .set('Authorization', asha.auth)
      .send(address);
    expect(
      (
        await api()
          .patch(`/api/v1/me/addresses/${a.body.id}`)
          .set('Authorization', ravi.auth)
          .send({ city: 'Xyz' })
      ).status,
    ).toBe(404);
    expect(
      (await api().delete(`/api/v1/me/addresses/${a.body.id}`).set('Authorization', ravi.auth))
        .status,
    ).toBe(404);
  });

  it('validates Indian phone numbers and PIN codes', async () => {
    const { auth } = await signUp();
    const res = await api()
      .post('/api/v1/me/addresses')
      .set('Authorization', auth)
      .send({ ...address, phone: '12345', pincode: '0123' });
    expect(res.status).toBe(400);
    const paths = res.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['phone', 'pincode']));
  });
});
