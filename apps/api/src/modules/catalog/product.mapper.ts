import {
  stockLevel,
  type AdminProductDetail,
  type AdminProductListItem,
  type ProductStatus,
} from '@avenzo/shared';
import type { Prisma } from '../../generated/prisma/client.js';

export const listInclude = {
  category: { select: { id: true, name: true } },
  images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
  variants: {
    where: { deletedAt: null },
    select: {
      pricePaise: true,
      stockQty: true,
      reservedQty: true,
      lowStockThreshold: true,
      isActive: true,
    },
  },
} satisfies Prisma.ProductInclude;

type ListRow = Prisma.ProductGetPayload<{ include: typeof listInclude }>;

export function toListItem(p: ListRow): AdminProductListItem {
  const live = p.variants.filter((v) => v.isActive);
  const pool = live.length ? live : p.variants;
  const prices = pool.map((v) => v.pricePaise);
  const available = live.map((v) => Math.max(0, v.stockQty - v.reservedQty));
  const stock = available.reduce((a, b) => a + b, 0);
  const anyLow = live.some((v) => v.stockQty - v.reservedQty <= v.lowStockThreshold);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    status: p.status as ProductStatus,
    isFeatured: p.isFeatured,
    category: p.category,
    image: p.images[0]?.url ?? null,
    variantCount: p.variants.length,
    minPricePaise: prices.length ? Math.min(...prices) : 0,
    maxPricePaise: prices.length ? Math.max(...prices) : 0,
    stock,
    stockLevel: stock <= 0 ? 'out' : anyLow ? 'low' : stockLevel(stock, 0),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export const detailInclude = {
  variants: { where: { deletedAt: null }, orderBy: { position: 'asc' } },
  images: { orderBy: { position: 'asc' } },
} satisfies Prisma.ProductInclude;

type DetailRow = Prisma.ProductGetPayload<{ include: typeof detailInclude }>;

export function toDetail(p: DetailRow): AdminProductDetail {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    categoryId: p.categoryId,
    brand: p.brand,
    shortDescription: p.shortDescription,
    description: p.description,
    status: p.status as ProductStatus,
    isFeatured: p.isFeatured,
    attributes: (p.attributes as Record<string, string> | null) ?? {},
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    ratingAvg: Number(p.ratingAvg),
    ratingCount: p.ratingCount,
    soldCount: p.soldCount,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      option: v.option,
      color: v.color,
      colorHex: v.colorHex,
      pricePaise: v.pricePaise,
      compareAtPaise: v.compareAtPaise,
      costPaise: v.costPaise,
      stockQty: v.stockQty,
      reservedQty: v.reservedQty,
      lowStockThreshold: v.lowStockThreshold,
      isActive: v.isActive,
    })),
    images: p.images.map((i) => ({
      id: i.id,
      url: i.url,
      publicId: i.cloudinaryPublicId,
      alt: i.alt,
      width: i.width,
      height: i.height,
    })),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}
