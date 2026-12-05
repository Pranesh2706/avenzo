import { z } from 'zod';
import { CATEGORY_TEMPLATES } from '../catalog.js';

const slug = z
  .string()
  .trim()
  .min(2, 'Use at least 2 characters')
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes only');

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : undefined));

const paise = z
  .number({ error: 'Enter an amount' })
  .int('Amount must be in whole paise')
  .min(100, 'Must be at least ₹1')
  .max(100_000_000, 'That is more than ₹10,00,000');

// ── Categories ──

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, 'Enter a category name').max(60),
  slug: slug.optional(),
  parentId: z.uuid().nullable().optional(),
  description: optionalText(500),
  template: z.enum(CATEGORY_TEMPLATES).nullable().optional(),
  isActive: z.boolean().default(true),
});
export type CategoryInput = z.input<typeof categoryInputSchema>;

export const reorderCategoriesSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(200),
});

// ── Products ──

export const variantInputSchema = z
  .object({
    id: z.uuid().optional(),
    sku: z
      .string()
      .trim()
      .min(2, 'Enter a SKU')
      .max(40)
      .regex(/^[A-Za-z0-9._-]+$/, 'Letters, numbers, dot, dash and underscore only')
      .transform((s) => s.toUpperCase()),
    option: optionalText(40),
    color: optionalText(40),
    colorHex: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour like #6a3a93')
      .nullish()
      .or(z.literal('').transform(() => undefined))
      .transform((v) => v ?? undefined),
    pricePaise: paise,
    compareAtPaise: paise.nullable().optional(),
    costPaise: paise.nullable().optional(),
    stockQty: z.number().int().min(0, 'Stock cannot be negative').max(1_000_000),
    lowStockThreshold: z.number().int().min(0).max(10_000).default(5),
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.compareAtPaise == null || v.compareAtPaise > v.pricePaise, {
    path: ['compareAtPaise'],
    message: 'MRP must be higher than the selling price',
  });
export type VariantInput = z.input<typeof variantInputSchema>;

export const imageInputSchema = z.object({
  id: z.uuid().optional(),
  url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (u) => u.startsWith('/api/v1/media/') || /^https:\/\//.test(u),
      'Unsupported image URL',
    ),
  publicId: optionalText(200),
  alt: optionalText(160),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
});
export type ImageInput = z.input<typeof imageInputSchema>;

export const PRODUCT_STATUSES = ['draft', 'active', 'archived'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const productInputSchema = z
  .object({
    name: z.string().trim().min(3, 'Enter a product name').max(120),
    slug: slug.optional(),
    categoryId: z.uuid('Choose a category'),
    brand: optionalText(60),
    shortDescription: optionalText(200),
    description: optionalText(5000),
    status: z.enum(PRODUCT_STATUSES).default('draft'),
    isFeatured: z.boolean().default(false),
    attributes: z.record(z.string().max(40), z.string().trim().max(200)).default({}),
    seoTitle: optionalText(70),
    seoDescription: optionalText(160),
    variants: z.array(variantInputSchema).min(1, 'Add at least one variant').max(100),
    images: z.array(imageInputSchema).max(12, 'Up to 12 images per product').default([]),
  })
  .superRefine((p, ctx) => {
    const seen = new Map<string, number>();
    p.variants.forEach((v, i) => {
      const sku = v.sku.toUpperCase();
      if (seen.has(sku)) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', i, 'sku'],
          message: 'This SKU is used twice',
        });
      }
      seen.set(sku, i);
    });
    if (p.status === 'active' && p.images.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['images'],
        message: 'Add at least one photo before publishing',
      });
    }
  });
export type ProductInput = z.input<typeof productInputSchema>;
export type ProductInputParsed = z.output<typeof productInputSchema>;

export const PRODUCT_SORTS = [
  'newest',
  'oldest',
  'name',
  'price_asc',
  'price_desc',
  'stock',
] as const;

export const productListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  status: z.enum(PRODUCT_STATUSES).optional(),
  categoryId: z.uuid().optional(),
  stock: z.enum(['in', 'low', 'out']).optional(),
  sort: z.enum(PRODUCT_SORTS).default('newest'),
});
export type ProductListQuery = z.input<typeof productListQuery>;

export const bulkProductSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(100),
  action: z.enum(['activate', 'draft', 'archive', 'delete']),
});
export type BulkProductInput = z.infer<typeof bulkProductSchema>;
