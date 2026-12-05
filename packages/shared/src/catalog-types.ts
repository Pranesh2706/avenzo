import type { CategoryTemplate, StockLevel } from './catalog.js';
import type { ProductStatus } from './schemas/catalog.js';

export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  /** Own template, if set. */
  template: CategoryTemplate | null;
  /** Template after inheriting from the parent. */
  effectiveTemplate: CategoryTemplate;
  isActive: boolean;
  position: number;
  productCount: number;
  children: CategoryNode[];
}

export interface ProductImageDto {
  id: string;
  url: string;
  publicId: string | null;
  alt: string | null;
  width: number | null;
  height: number | null;
}

export interface VariantDto {
  id: string;
  sku: string;
  option: string | null;
  color: string | null;
  colorHex: string | null;
  pricePaise: number;
  compareAtPaise: number | null;
  costPaise: number | null;
  stockQty: number;
  reservedQty: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  category: { id: string; name: string };
  image: string | null;
  variantCount: number;
  minPricePaise: number;
  maxPricePaise: number;
  stock: number;
  stockLevel: StockLevel;
  updatedAt: string;
}

export interface AdminProductDetail {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  brand: string | null;
  shortDescription: string | null;
  description: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  attributes: Record<string, string>;
  seoTitle: string | null;
  seoDescription: string | null;
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  variants: VariantDto[];
  images: ProductImageDto[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductStatusCounts {
  all: number;
  active: number;
  draft: number;
  archived: number;
  lowStock: number;
  outOfStock: number;
}

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number | null;
  height: number | null;
}
