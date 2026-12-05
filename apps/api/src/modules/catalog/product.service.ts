import type { Request } from 'express';
import {
  slugify,
  type BulkProductInput,
  type Paginated,
  type AdminProductListItem,
  type ProductInputParsed,
  type ProductStatusCounts,
} from '@avenzo/shared';
import type { z } from 'zod';
import type { productListQuery } from '@avenzo/shared';
import { prisma } from '../../lib/prisma.js';
import { logActivity } from '../../lib/activity.js';
import { AppError } from '../../utils/AppError.js';
import type { AuthedAdmin } from '../../middleware/auth.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { detailInclude, listInclude, toDetail, toListItem } from './product.mapper.js';

type ListQuery = z.output<typeof productListQuery>;
type Tx = Prisma.TransactionClient;

const variantTitle = (option?: string, color?: string) =>
  [option, color].filter(Boolean).join(' / ') || 'Default';
const tombstone = (value: string, id: string) => `${value}~del~${id.slice(0, 8)}`;

// ── Reading ──

async function categoryWithChildren(categoryId: string): Promise<string[]> {
  const children = await prisma.category.findMany({
    where: { parentId: categoryId, deletedAt: null },
    select: { id: true },
  });
  return [categoryId, ...children.map((c) => c.id)];
}

async function buildWhere(q: ListQuery): Promise<Prisma.ProductWhereInput> {
  const where: Prisma.ProductWhereInput = { deletedAt: null };
  if (q.status) where.status = q.status;
  if (q.categoryId) where.categoryId = { in: await categoryWithChildren(q.categoryId) };
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: 'insensitive' } },
      { brand: { contains: q.q, mode: 'insensitive' } },
      { variants: { some: { deletedAt: null, sku: { contains: q.q, mode: 'insensitive' } } } },
    ];
  }
  const live = { deletedAt: null, isActive: true };
  const fields = prisma.productVariant.fields;
  if (q.stock === 'out')
    where.variants = { none: { ...live, stockQty: { gt: fields.reservedQty } } };
  if (q.stock === 'in')
    where.variants = {
      every: {
        OR: [
          { isActive: false },
          { deletedAt: { not: null } },
          { stockQty: { gt: fields.lowStockThreshold } },
        ],
      },
    };
  if (q.stock === 'low') {
    where.AND = [
      { variants: { some: { ...live, stockQty: { lte: fields.lowStockThreshold } } } },
      { variants: { some: { ...live, stockQty: { gt: fields.reservedQty } } } },
    ];
  }
  return where;
}

export async function listProducts(q: ListQuery): Promise<Paginated<AdminProductListItem>> {
  const where = await buildWhere(q);
  const skip = (q.page - 1) * q.limit;
  const total = await prisma.product.count({ where });

  let rows;
  if (q.sort === 'price_asc' || q.sort === 'price_desc' || q.sort === 'stock') {
    // Price and stock live on variants, so rank products by their variants first.
    const groups = await prisma.productVariant.groupBy({
      by: ['productId'],
      where: { deletedAt: null, product: where },
      _min: { pricePaise: true },
      _sum: { stockQty: true },
      orderBy:
        q.sort === 'stock'
          ? { _sum: { stockQty: 'asc' } }
          : { _min: { pricePaise: q.sort === 'price_asc' ? 'asc' : 'desc' } },
      skip,
      take: q.limit,
    });
    const ids = groups.map((g) => g.productId);
    const found = await prisma.product.findMany({
      where: { id: { in: ids } },
      include: listInclude,
    });
    rows = ids.map((id) => found.find((p) => p.id === id)!).filter(Boolean);
  } else {
    const orderBy: Prisma.ProductOrderByWithRelationInput =
      q.sort === 'name' ? { name: 'asc' } : { createdAt: q.sort === 'oldest' ? 'asc' : 'desc' };
    rows = await prisma.product.findMany({
      where,
      include: listInclude,
      orderBy: [orderBy, { id: 'asc' }],
      skip,
      take: q.limit,
    });
  }
  return { data: rows.map(toListItem), meta: { page: q.page, limit: q.limit, total } };
}

export async function statusCounts(): Promise<ProductStatusCounts> {
  const base = { deletedAt: null };
  const [all, active, draft, archived, low, out] = await Promise.all([
    prisma.product.count({ where: base }),
    prisma.product.count({ where: { ...base, status: 'active' } }),
    prisma.product.count({ where: { ...base, status: 'draft' } }),
    prisma.product.count({ where: { ...base, status: 'archived' } }),
    prisma.product.count({
      where: await buildWhere({ stock: 'low', page: 1, limit: 1, sort: 'newest' }),
    }),
    prisma.product.count({
      where: await buildWhere({ stock: 'out', page: 1, limit: 1, sort: 'newest' }),
    }),
  ]);
  return { all, active, draft, archived, lowStock: low, outOfStock: out };
}

export async function getProduct(id: string) {
  const p = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: detailInclude,
  });
  if (!p) throw AppError.notFound('Product');
  return toDetail(p);
}

// ── Writing ──

async function uniqueProductSlug(tx: Tx, base: string, exceptId?: string) {
  const root = slugify(base) || 'product';
  for (let i = 0; i < 100; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const clash = await tx.product.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!clash || clash.id === exceptId) return candidate;
  }
  throw AppError.conflict('Could not find a free URL for this product');
}

async function assertCategory(tx: Tx, id: string) {
  const c = await tx.category.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!c)
    throw AppError.badRequest('Some fields are invalid', [
      { path: 'categoryId', message: 'This category no longer exists' },
    ]);
}

/** Turns a unique-SKU clash from the database into a friendly field error. */
async function assertSkusFree(tx: Tx, input: ProductInputParsed, productId?: string) {
  const skus = input.variants.map((v) => v.sku);
  const taken = await tx.productVariant.findMany({
    where: { sku: { in: skus }, ...(productId ? { productId: { not: productId } } : {}) },
    select: { sku: true },
  });
  if (taken.length) {
    const details = input.variants
      .map((v, i) => ({ v, i }))
      .filter(({ v }) => taken.some((t) => t.sku === v.sku))
      .map(({ i }) => ({
        path: `variants.${i}.sku`,
        message: 'Another product already uses this SKU',
      }));
    throw new AppError(409, 'CONFLICT', 'Some SKUs are already in use', details);
  }
}

function productData(input: ProductInputParsed) {
  return {
    name: input.name,
    categoryId: input.categoryId,
    brand: input.brand ?? null,
    shortDescription: input.shortDescription ?? null,
    description: input.description ?? null,
    status: input.status,
    isFeatured: input.isFeatured,
    attributes: Object.fromEntries(Object.entries(input.attributes).filter(([, v]) => v !== '')),
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
  };
}

function variantData(v: ProductInputParsed['variants'][number], position: number) {
  return {
    sku: v.sku,
    title: variantTitle(v.option, v.color),
    option: v.option ?? null,
    color: v.color ?? null,
    colorHex: v.colorHex ?? null,
    pricePaise: v.pricePaise,
    compareAtPaise: v.compareAtPaise ?? null,
    costPaise: v.costPaise ?? null,
    lowStockThreshold: v.lowStockThreshold,
    isActive: v.isActive,
    position,
  };
}

const imageData = (img: ProductInputParsed['images'][number], position: number, name: string) => ({
  url: img.url,
  cloudinaryPublicId: img.publicId ?? null,
  alt: img.alt ?? name,
  width: img.width ?? null,
  height: img.height ?? null,
  position,
});

export async function createProduct(admin: AuthedAdmin, input: ProductInputParsed, req: Request) {
  const id = await prisma.$transaction(async (tx) => {
    await assertCategory(tx, input.categoryId);
    await assertSkusFree(tx, input);
    if (input.slug && (await tx.product.findUnique({ where: { slug: input.slug } }))) {
      throw new AppError(409, 'CONFLICT', 'This URL is taken', [
        { path: 'slug', message: 'Another product already uses this URL' },
      ]);
    }
    const product = await tx.product.create({
      data: {
        ...productData(input),
        slug: input.slug ?? (await uniqueProductSlug(tx, input.name)),
        images: { create: input.images.map((img, i) => imageData(img, i, input.name)) },
      },
    });
    for (const [i, v] of input.variants.entries()) {
      const variant = await tx.productVariant.create({
        data: { ...variantData(v, i), productId: product.id, stockQty: v.stockQty },
      });
      if (v.stockQty > 0) {
        await tx.stockMovement.create({
          data: {
            variantId: variant.id,
            type: 'restock',
            qtyChange: v.stockQty,
            qtyAfter: v.stockQty,
            reason: 'Opening stock',
            adminId: admin.id,
          },
        });
      }
    }
    return product.id;
  });
  await logActivity(req, {
    adminId: admin.id,
    action: 'product.created',
    entityType: 'product',
    entityId: id,
    after: { name: input.name, status: input.status },
  });
  return getProduct(id);
}

export async function updateProduct(
  admin: AuthedAdmin,
  id: string,
  input: ProductInputParsed,
  req: Request,
) {
  const before = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: detailInclude,
  });
  if (!before) throw AppError.notFound('Product');

  await prisma.$transaction(async (tx) => {
    await assertCategory(tx, input.categoryId);
    await assertSkusFree(tx, input, id);
    let slug = before.slug;
    if (input.slug && input.slug !== before.slug) {
      const clash = await tx.product.findUnique({ where: { slug: input.slug } });
      if (clash && clash.id !== id) {
        throw new AppError(409, 'CONFLICT', 'This URL is taken', [
          { path: 'slug', message: 'Another product already uses this URL' },
        ]);
      }
      slug = input.slug;
    }
    await tx.product.update({ where: { id }, data: { ...productData(input), slug } });

    // Variants: update the ones we know, add new ones, retire the removed ones.
    const keep = new Set(input.variants.filter((v) => v.id).map((v) => v.id!));
    for (const old of before.variants.filter((v) => !keep.has(v.id))) {
      await tx.productVariant.update({
        where: { id: old.id },
        data: { deletedAt: new Date(), isActive: false, sku: tombstone(old.sku, old.id) },
      });
    }
    for (const [i, v] of input.variants.entries()) {
      const existing = v.id ? before.variants.find((x) => x.id === v.id) : undefined;
      if (v.id && !existing) throw AppError.badRequest('A variant does not belong to this product');
      if (existing) {
        await tx.productVariant.update({
          where: { id: existing.id },
          data: { ...variantData(v, i), stockQty: v.stockQty },
        });
        const delta = v.stockQty - existing.stockQty;
        if (delta !== 0) {
          await tx.stockMovement.create({
            data: {
              variantId: existing.id,
              type: 'adjustment',
              qtyChange: delta,
              qtyAfter: v.stockQty,
              reason: 'Edited in product editor',
              adminId: admin.id,
            },
          });
        }
      } else {
        const created = await tx.productVariant.create({
          data: { ...variantData(v, i), productId: id, stockQty: v.stockQty },
        });
        if (v.stockQty > 0) {
          await tx.stockMovement.create({
            data: {
              variantId: created.id,
              type: 'restock',
              qtyChange: v.stockQty,
              qtyAfter: v.stockQty,
              reason: 'Opening stock',
              adminId: admin.id,
            },
          });
        }
      }
    }

    // Images: the list order is the display order; the first image is the cover.
    const keepImages = new Set(input.images.filter((img) => img.id).map((img) => img.id!));
    await tx.productImage.deleteMany({ where: { productId: id, id: { notIn: [...keepImages] } } });
    for (const [i, img] of input.images.entries()) {
      if (img.id && before.images.some((x) => x.id === img.id)) {
        await tx.productImage.update({
          where: { id: img.id },
          data: { position: i, alt: img.alt ?? input.name },
        });
      } else {
        await tx.productImage.create({ data: { ...imageData(img, i, input.name), productId: id } });
      }
    }
  });

  await logActivity(req, {
    adminId: admin.id,
    action: 'product.updated',
    entityType: 'product',
    entityId: id,
    before: { name: before.name, status: before.status },
    after: { name: input.name, status: input.status },
  });
  return getProduct(id);
}

async function softDelete(tx: Tx, id: string) {
  const p = await tx.product.findUniqueOrThrow({ where: { id }, include: { variants: true } });
  await tx.product.update({
    where: { id },
    data: { deletedAt: new Date(), status: 'archived', slug: tombstone(p.slug, p.id) },
  });
  for (const v of p.variants.filter((x) => !x.deletedAt)) {
    await tx.productVariant.update({
      where: { id: v.id },
      data: { deletedAt: new Date(), isActive: false, sku: tombstone(v.sku, v.id) },
    });
  }
}

export async function deleteProduct(admin: AuthedAdmin, id: string, req: Request) {
  const p = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!p) throw AppError.notFound('Product');
  await prisma.$transaction((tx) => softDelete(tx, id));
  await logActivity(req, {
    adminId: admin.id,
    action: 'product.deleted',
    entityType: 'product',
    entityId: id,
    before: { name: p.name },
  });
}

export async function bulkProducts(admin: AuthedAdmin, input: BulkProductInput, req: Request) {
  const products = await prisma.product.findMany({
    where: { id: { in: input.ids }, deletedAt: null },
    select: { id: true, _count: { select: { images: true } } },
  });
  let skipped = 0;
  let ids = products.map((p) => p.id);
  if (input.action === 'activate') {
    // Never publish a product with no photo.
    const ready = products.filter((p) => p._count.images > 0).map((p) => p.id);
    skipped = ids.length - ready.length;
    ids = ready;
  }
  if (input.action === 'delete') {
    await prisma.$transaction(async (tx) => {
      for (const id of ids) await softDelete(tx, id);
    });
  } else {
    const status =
      input.action === 'activate' ? 'active' : input.action === 'draft' ? 'draft' : 'archived';
    await prisma.product.updateMany({ where: { id: { in: ids } }, data: { status } });
  }
  await logActivity(req, {
    adminId: admin.id,
    action: `product.bulk_${input.action}`,
    entityType: 'product',
    after: { count: ids.length },
  });
  return { updated: ids.length, skipped };
}

export async function duplicateProduct(admin: AuthedAdmin, id: string, req: Request) {
  const p = await getProduct(id);
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const copy = await createProduct(
    admin,
    {
      name: `${p.name} (copy)`.slice(0, 120),
      categoryId: p.categoryId,
      brand: p.brand ?? undefined,
      shortDescription: p.shortDescription ?? undefined,
      description: p.description ?? undefined,
      status: 'draft',
      isFeatured: false,
      attributes: p.attributes,
      seoTitle: undefined,
      seoDescription: undefined,
      variants: p.variants.map((v) => ({
        sku: `${v.sku}-${suffix}`.slice(0, 40),
        option: v.option ?? undefined,
        color: v.color ?? undefined,
        colorHex: v.colorHex ?? undefined,
        pricePaise: v.pricePaise,
        compareAtPaise: v.compareAtPaise,
        costPaise: v.costPaise,
        stockQty: 0,
        lowStockThreshold: v.lowStockThreshold,
        isActive: v.isActive,
      })),
      images: p.images.map((img) => ({
        url: img.url,
        publicId: img.publicId ?? undefined,
        alt: img.alt ?? undefined,
        width: img.width,
        height: img.height,
      })),
    },
    req,
  );
  return copy;
}
