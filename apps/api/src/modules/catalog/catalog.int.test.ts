import { beforeEach, describe, expect, it } from 'vitest';
import { PASSWORD, api, createAdmin, resetDb, seedRoles } from '../../test/helpers.js';
import { prisma } from '../../lib/prisma.js';

async function tokenFor(role: string) {
  const admin = await createAdmin(role);
  const res = await api()
    .post('/api/v1/admin/auth/login')
    .send({ email: admin.email, password: PASSWORD });
  return `Bearer ${res.body.accessToken}`;
}

/** Smallest valid PNG header with the given size (enough for the sniffer). */
function png(width: number, height: number) {
  const b = Buffer.alloc(64);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
}

let owner: string;
let dressesId: string;

const variant = (sku: string, over: Record<string, unknown> = {}) => ({
  sku,
  option: 'M',
  color: 'Plum',
  colorHex: '#6a3a93',
  pricePaise: 149900,
  compareAtPaise: 199900,
  stockQty: 10,
  lowStockThreshold: 3,
  ...over,
});

const image = { url: '/api/v1/media/seed/x.svg', alt: 'Front' };

async function createProduct(over: Record<string, unknown> = {}) {
  return api()
    .post('/api/v1/admin/products')
    .set('Authorization', owner)
    .send({
      name: 'Tiered Cotton Midi',
      categoryId: dressesId,
      status: 'active',
      variants: [variant('TCM-M')],
      images: [image],
      ...over,
    });
}

beforeEach(async () => {
  await resetDb();
  await seedRoles();
  owner = await tokenFor('Owner');
  const res = await api()
    .post('/api/v1/admin/categories')
    .set('Authorization', owner)
    .send({ name: 'Dresses', template: 'apparel' });
  dressesId = res.body.id;
});

describe('categories', () => {
  it('builds a tree where subcategories inherit the template', async () => {
    const sub = await api()
      .post('/api/v1/admin/categories')
      .set('Authorization', owner)
      .send({ name: 'Party dresses', parentId: dressesId });
    expect(sub.status).toBe(201);
    expect(sub.body.slug).toBe('party-dresses');

    const tree = await api().get('/api/v1/admin/categories').set('Authorization', owner);
    expect(tree.body).toHaveLength(1);
    expect(tree.body[0].children[0]).toMatchObject({
      name: 'Party dresses',
      template: null,
      effectiveTemplate: 'apparel',
    });
  });

  it('refuses a third level and deleting a category that still has products', async () => {
    const sub = await api()
      .post('/api/v1/admin/categories')
      .set('Authorization', owner)
      .send({ name: 'Midi', parentId: dressesId });
    const deep = await api()
      .post('/api/v1/admin/categories')
      .set('Authorization', owner)
      .send({ name: 'Deep', parentId: sub.body.id });
    expect(deep.status).toBe(400);

    await createProduct();
    const del = await api()
      .delete(`/api/v1/admin/categories/${dressesId}`)
      .set('Authorization', owner);
    expect(del.status).toBe(409);
  });
});

describe('products', () => {
  it('creates a product with variants, opening stock and a unique slug', async () => {
    const a = await createProduct();
    expect(a.status).toBe(201);
    expect(a.body.slug).toBe('tiered-cotton-midi');
    expect(a.body.variants[0]).toMatchObject({ sku: 'TCM-M', option: 'M', stockQty: 10 });
    expect(await prisma.stockMovement.count({ where: { type: 'restock' } })).toBe(1);

    const b = await createProduct({ variants: [variant('TCM-L', { option: 'L' })] });
    expect(b.body.slug).toBe('tiered-cotton-midi-2');
  });

  it('rejects a duplicate SKU with a field error', async () => {
    await createProduct();
    const res = await createProduct({ name: 'Another dress', variants: [variant('tcm-m')] });
    expect(res.status).toBe(409);
    expect(res.body.error.details[0]).toMatchObject({ path: 'variants.0.sku' });
  });

  it('will not publish a product without a photo, or with MRP below price', async () => {
    const noPhoto = await createProduct({ images: [] });
    expect(noPhoto.status).toBe(400);
    const badMrp = await createProduct({ variants: [variant('X1', { compareAtPaise: 100000 })] });
    expect(badMrp.status).toBe(400);
  });

  it('updates variants: edits, adds, retires, and logs stock changes', async () => {
    const created = (await createProduct()).body;
    const res = await api()
      .put(`/api/v1/admin/products/${created.id}`)
      .set('Authorization', owner)
      .send({
        name: 'Tiered Cotton Midi',
        categoryId: dressesId,
        status: 'active',
        images: [{ ...created.images[0] }],
        variants: [variant('TCM-L', { option: 'L', stockQty: 4 })],
      });
    expect(res.status).toBe(200);
    expect(res.body.variants.map((v: { sku: string }) => v.sku)).toEqual(['TCM-L']);

    // The retired SKU is free to use again.
    const again = await createProduct({ name: 'Reuse', variants: [variant('TCM-M')] });
    expect(again.status).toBe(201);

    const keepId = res.body.variants[0].id;
    await api()
      .put(`/api/v1/admin/products/${created.id}`)
      .set('Authorization', owner)
      .send({
        name: 'Tiered Cotton Midi',
        categoryId: dressesId,
        images: [image],
        variants: [variant('TCM-L', { id: keepId, option: 'L', stockQty: 9 })],
      });
    const adj = await prisma.stockMovement.findFirst({
      where: { variantId: keepId, type: 'adjustment' },
    });
    expect(adj).toMatchObject({ qtyChange: 5, qtyAfter: 9 });
  });

  it('lists with search, status and stock filters, price sort and counts', async () => {
    await createProduct({
      name: 'Satin Gown',
      variants: [variant('SG-1', { pricePaise: 329900, compareAtPaise: null })],
    });
    await createProduct({
      name: 'Cotton Shirt Dress',
      status: 'draft',
      variants: [variant('CS-1', { pricePaise: 99900, compareAtPaise: null, stockQty: 0 })],
    });
    await createProduct({
      name: 'Wrap Dress',
      variants: [variant('WD-1', { pricePaise: 179900, compareAtPaise: null, stockQty: 2 })],
    });

    const get = (q: string) => api().get(`/api/v1/admin/products?${q}`).set('Authorization', owner);

    expect((await get('q=satin')).body.data.map((p: { name: string }) => p.name)).toEqual([
      'Satin Gown',
    ]);
    expect((await get('q=wd-1')).body.meta.total).toBe(1);
    expect((await get('status=draft')).body.data[0].name).toBe('Cotton Shirt Dress');
    expect((await get('stock=out')).body.data.map((p: { name: string }) => p.name)).toEqual([
      'Cotton Shirt Dress',
    ]);
    expect((await get('stock=low')).body.data.map((p: { name: string }) => p.name)).toEqual([
      'Wrap Dress',
    ]);
    expect(
      (await get('sort=price_asc')).body.data.map(
        (p: { minPricePaise: number }) => p.minPricePaise,
      ),
    ).toEqual([99900, 179900, 329900]);

    const counts = await api().get('/api/v1/admin/products/counts').set('Authorization', owner);
    expect(counts.body).toMatchObject({ all: 3, active: 2, draft: 1, outOfStock: 1, lowStock: 1 });
  });

  it('bulk actions skip products without photos when publishing', async () => {
    const a = (await createProduct({ status: 'draft' })).body;
    const b = (
      await createProduct({
        name: 'No photo',
        status: 'draft',
        images: [],
        variants: [variant('NP-1')],
      })
    ).body;
    const res = await api()
      .post('/api/v1/admin/products/bulk')
      .set('Authorization', owner)
      .send({ ids: [a.id, b.id], action: 'activate' });
    expect(res.body).toEqual({ updated: 1, skipped: 1 });

    await api()
      .post('/api/v1/admin/products/bulk')
      .set('Authorization', owner)
      .send({ ids: [a.id], action: 'delete' });
    expect(
      (await api().get(`/api/v1/admin/products/${a.id}`).set('Authorization', owner)).status,
    ).toBe(404);
  });

  it('only lets roles with products.write change the catalog', async () => {
    const support = await tokenFor('Support');
    const read = await api().get('/api/v1/admin/products').set('Authorization', support);
    expect(read.status).toBe(200);
    const write = await api()
      .post('/api/v1/admin/products')
      .set('Authorization', support)
      .send({ name: 'Nope', categoryId: dressesId, variants: [variant('NOPE')] });
    expect(write.status).toBe(403);
  });
});

describe('uploads', () => {
  it('stores real images and serves them back', async () => {
    const res = await api()
      .post('/api/v1/admin/uploads')
      .set('Authorization', owner)
      .attach('file', png(1200, 1500), 'photo.png');
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ width: 1200, height: 1500 });
    expect(res.body.url).toMatch(/^\/api\/v1\/media\/.+\.png$/);
    const file = await api().get(res.body.url);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/png');
  });

  it('rejects files that are not images, even if they claim to be', async () => {
    const res = await api()
      .post('/api/v1/admin/uploads')
      .set('Authorization', owner)
      .attach('file', Buffer.from('<script>alert(1)</script> just text padding'), {
        filename: 'evil.png',
        contentType: 'image/png',
      });
    expect(res.status).toBe(400);
    const tiny = await api()
      .post('/api/v1/admin/uploads')
      .set('Authorization', owner)
      .attach('file', png(50, 50), 'tiny.png');
    expect(tiny.status).toBe(400);
  });
});
