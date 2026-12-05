import {
  TEMPLATE_CONFIG,
  productInputSchema,
  rupeesToPaise,
  type AdminProductDetail,
  type ProductInput,
  type ProductStatus,
} from '@avenzo/shared';

/**
 * The editor keeps money and stock as text (what the admin typed), then
 * converts to paise and integers only when saving. This avoids fighting the
 * user while they type "1,299.5".
 */
export interface VariantRow {
  id?: string;
  option: string;
  color: string;
  colorHex: string;
  sku: string;
  price: string;
  mrp: string;
  cost: string;
  stock: string;
  low: string;
  isActive: boolean;
  /** Read-only: units held by unpaid orders. */
  reserved?: number;
}

export interface ImageItem {
  /** Stable key for React and drag reordering. */
  key: string;
  id?: string;
  url: string;
  publicId?: string | null;
  alt: string;
  width?: number | null;
  height?: number | null;
  /** Local preview while uploading. */
  preview?: string;
  progress?: number;
  error?: string;
  /** Kept until the upload succeeds, so a failed upload can be retried. */
  file?: File;
}

export interface ProductFormValues {
  name: string;
  slug: string;
  categoryId: string;
  brand: string;
  shortDescription: string;
  description: string;
  status: ProductStatus;
  isFeatured: boolean;
  attributes: Record<string, string>;
  seoTitle: string;
  seoDescription: string;
  variants: VariantRow[];
}

/** Every attribute key any template can ask for, so each field starts as "" (not undefined). */
const ALL_ATTRIBUTE_KEYS = [
  ...new Set(Object.values(TEMPLATE_CONFIG).flatMap((t) => t.attributes.map((a) => a.key))),
];
const blankAttributes = () => Object.fromEntries(ALL_ATTRIBUTE_KEYS.map((k) => [k, '']));

const paiseToText = (p: number | null | undefined) => (p == null ? '' : String(p / 100));

export function emptyVariant(partial: Partial<VariantRow> = {}): VariantRow {
  return {
    option: '',
    color: '',
    colorHex: '',
    sku: '',
    price: '',
    mrp: '',
    cost: '',
    stock: '0',
    low: '5',
    isActive: true,
    ...partial,
  };
}

export function emptyProduct(categoryId = ''): ProductFormValues {
  return {
    name: '',
    slug: '',
    categoryId,
    brand: '',
    shortDescription: '',
    description: '',
    status: 'draft',
    isFeatured: false,
    attributes: blankAttributes(),
    seoTitle: '',
    seoDescription: '',
    variants: [emptyVariant()],
  };
}

export function toFormValues(p: AdminProductDetail): ProductFormValues {
  return {
    name: p.name,
    slug: p.slug,
    categoryId: p.categoryId,
    brand: p.brand ?? '',
    shortDescription: p.shortDescription ?? '',
    description: p.description ?? '',
    status: p.status,
    isFeatured: p.isFeatured,
    attributes: { ...blankAttributes(), ...p.attributes },
    seoTitle: p.seoTitle ?? '',
    seoDescription: p.seoDescription ?? '',
    variants: p.variants.map((v) => ({
      id: v.id,
      option: v.option ?? '',
      color: v.color ?? '',
      colorHex: v.colorHex ?? '',
      sku: v.sku,
      price: paiseToText(v.pricePaise),
      mrp: paiseToText(v.compareAtPaise),
      cost: paiseToText(v.costPaise),
      stock: String(v.stockQty),
      low: String(v.lowStockThreshold),
      isActive: v.isActive,
      reserved: v.reservedQty,
    })),
  };
}

export function toImageItems(p: AdminProductDetail): ImageItem[] {
  return p.images.map((i) => ({
    key: i.id,
    id: i.id,
    url: i.url,
    publicId: i.publicId,
    alt: i.alt ?? '',
    width: i.width,
    height: i.height,
  }));
}

/** "1,299.50" -> 129950. Returns NaN for text that is not a number. */
export function parseRupees(text: string): number {
  const clean = text.replace(/[,\s₹]/g, '');
  if (clean === '') return NaN;
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return NaN;
  return rupeesToPaise(Number(clean));
}

function parseCount(text: string): number {
  const clean = text.replace(/[,\s]/g, '');
  return /^\d+$/.test(clean) ? Number(clean) : NaN;
}

/** Maps schema field names back to the editor's text field names. */
const FIELD_MAP: Record<string, keyof VariantRow> = {
  pricePaise: 'price',
  compareAtPaise: 'mrp',
  costPaise: 'cost',
  stockQty: 'stock',
  lowStockThreshold: 'low',
};

export interface FormIssue {
  path: string;
  message: string;
}

/**
 * Builds the API body and validates it with the same schema the API uses,
 * so every error appears under the right field before anything is sent.
 */
export function buildProductInput(
  values: ProductFormValues,
  images: ImageItem[],
): { input: ProductInput; issues: FormIssue[] } {
  const issues: FormIssue[] = [];
  const optionalPaise = (text: string, path: string) => {
    if (text.trim() === '') return null;
    const v = parseRupees(text);
    if (Number.isNaN(v)) issues.push({ path, message: 'Enter an amount like 1299 or 1299.50' });
    return Number.isNaN(v) ? null : v;
  };

  const variants = values.variants.map((v, i) => {
    const price = parseRupees(v.price);
    if (Number.isNaN(price))
      issues.push({ path: `variants.${i}.price`, message: 'Enter a selling price' });
    const stock = parseCount(v.stock || '0');
    if (Number.isNaN(stock))
      issues.push({ path: `variants.${i}.stock`, message: 'Whole numbers only' });
    const low = parseCount(v.low || '0');
    if (Number.isNaN(low))
      issues.push({ path: `variants.${i}.low`, message: 'Whole numbers only' });
    return {
      id: v.id,
      sku: v.sku,
      option: v.option || undefined,
      color: v.color || undefined,
      colorHex: v.colorHex || undefined,
      pricePaise: Number.isNaN(price) ? 0 : price,
      compareAtPaise: optionalPaise(v.mrp, `variants.${i}.mrp`),
      costPaise: optionalPaise(v.cost, `variants.${i}.cost`),
      stockQty: Number.isNaN(stock) ? 0 : stock,
      lowStockThreshold: Number.isNaN(low) ? 5 : low,
      isActive: v.isActive,
    };
  });

  const attributes = Object.fromEntries(
    Object.entries(values.attributes)
      .map(([k, v]) => [k, v.trim()] as const)
      .filter(([, v]) => v !== ''),
  );

  const input: ProductInput = {
    name: values.name,
    slug: values.slug || undefined,
    categoryId: values.categoryId,
    brand: values.brand,
    shortDescription: values.shortDescription,
    description: values.description,
    status: values.status,
    isFeatured: values.isFeatured,
    attributes,
    seoTitle: values.seoTitle,
    seoDescription: values.seoDescription,
    variants,
    images: images
      .filter((i) => i.url && !i.error)
      .map((i) => ({
        id: i.id,
        url: i.url,
        publicId: i.publicId ?? undefined,
        alt: i.alt || undefined,
        width: i.width ?? undefined,
        height: i.height ?? undefined,
      })),
  };

  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path
        .map((p) => (typeof p === 'string' ? (FIELD_MAP[p] ?? p) : String(p)))
        .join('.');
      // Our own text checks above already explain bad numbers better.
      if (!issues.some((i) => i.path === path)) issues.push({ path, message: issue.message });
    }
  }
  return { input, issues };
}

/** API paths ("variants.0.pricePaise") to editor paths ("variants.0.price"). */
export function editorPath(apiPath: string): string {
  return apiPath
    .split('.')
    .map((p) => FIELD_MAP[p] ?? p)
    .join('.');
}

/** "Rose Gold" + "M" -> "AVZ-DRS-M-ROSE". Uppercase, safe characters only. */
export function suggestSku(prefix: string, option: string, color: string): string {
  const part = (s: string, n: number) =>
    s
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, n);
  return [prefix, part(option, 8), part(color, 4)].filter(Boolean).join('-');
}

export function skuPrefix(name: string, brand: string): string {
  const words = `${brand} ${name}`.trim().split(/\s+/).filter(Boolean);
  const letters = words
    .map((w) => w.replace(/[^A-Za-z0-9]/g, '')[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 5);
  return letters || 'SKU';
}
