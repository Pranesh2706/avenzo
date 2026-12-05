import type { Request } from 'express';
import {
  CATEGORY_TEMPLATES,
  slugify,
  type CategoryInput,
  type CategoryNode,
  type CategoryTemplate,
} from '@avenzo/shared';
import { prisma } from '../../lib/prisma.js';
import { logActivity } from '../../lib/activity.js';
import { AppError } from '../../utils/AppError.js';
import type { AuthedAdmin } from '../../middleware/auth.js';

const MAX_DEPTH = 2; // top level + one level of subcategories keeps navigation simple

const asTemplate = (t: string | null): CategoryTemplate | null =>
  t && (CATEGORY_TEMPLATES as readonly string[]).includes(t) ? (t as CategoryTemplate) : null;

/** Every live category as a tree, children sorted by position. */
export async function categoryTree(): Promise<CategoryNode[]> {
  const rows = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ position: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { products: { where: { deletedAt: null } } } } },
  });
  const nodes = new Map<string, CategoryNode>();
  for (const r of rows) {
    nodes.set(r.id, {
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      parentId: r.parentId,
      template: asTemplate(r.template),
      effectiveTemplate: 'general',
      isActive: r.isActive,
      position: r.position,
      productCount: r._count.products,
      children: [],
    });
  }
  const roots: CategoryNode[] = [];
  for (const n of nodes.values()) {
    const parent = n.parentId ? nodes.get(n.parentId) : undefined;
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  const resolve = (n: CategoryNode, inherited: CategoryTemplate) => {
    n.effectiveTemplate = n.template ?? inherited;
    n.children.forEach((c) => resolve(c, n.effectiveTemplate));
  };
  roots.forEach((r) => resolve(r, 'general'));
  return roots;
}

async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  const root = slugify(base) || 'category';
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const clash = await prisma.category.findUnique({ where: { slug: candidate } });
    if (!clash || clash.id === exceptId) return candidate;
  }
  throw AppError.conflict('Could not find a free URL for this category');
}

async function checkParent(parentId: string | null | undefined, selfId?: string) {
  if (!parentId) return;
  if (parentId === selfId) throw AppError.badRequest('A category cannot be its own parent');
  const parent = await prisma.category.findFirst({ where: { id: parentId, deletedAt: null } });
  if (!parent) throw AppError.badRequest('The parent category does not exist');
  if (parent.parentId) {
    throw AppError.badRequest(`Categories can be at most ${MAX_DEPTH} levels deep`);
  }
  if (selfId) {
    const hasChildren = await prisma.category.count({
      where: { parentId: selfId, deletedAt: null },
    });
    if (hasChildren) throw AppError.badRequest('Move this category’s subcategories first');
  }
}

export async function createCategory(admin: AuthedAdmin, input: CategoryInput, req: Request) {
  await checkParent(input.parentId);
  if (input.slug && (await prisma.category.findUnique({ where: { slug: input.slug } }))) {
    throw AppError.conflict('Another category already uses this URL');
  }
  const position = await prisma.category.count({
    where: { parentId: input.parentId ?? null, deletedAt: null },
  });
  const created = await prisma.category.create({
    data: {
      name: input.name,
      slug: input.slug ?? (await uniqueSlug(input.name)),
      parentId: input.parentId ?? null,
      description: input.description ?? null,
      template: input.template ?? null,
      isActive: input.isActive ?? true,
      position,
    },
  });
  await logActivity(req, {
    adminId: admin.id,
    action: 'category.created',
    entityType: 'category',
    entityId: created.id,
    after: { name: created.name },
  });
  return created;
}

export async function updateCategory(
  admin: AuthedAdmin,
  id: string,
  input: CategoryInput,
  req: Request,
) {
  const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw AppError.notFound('Category');
  if (input.parentId !== undefined && input.parentId !== existing.parentId)
    await checkParent(input.parentId, id);
  if (input.slug && input.slug !== existing.slug) {
    const clash = await prisma.category.findUnique({ where: { slug: input.slug } });
    if (clash && clash.id !== id) throw AppError.conflict('Another category already uses this URL');
  }
  const updated = await prisma.category.update({
    where: { id },
    data: {
      name: input.name,
      slug: input.slug ?? existing.slug,
      parentId: input.parentId === undefined ? existing.parentId : input.parentId,
      description: input.description ?? null,
      template: input.template === undefined ? existing.template : input.template,
      isActive: input.isActive ?? existing.isActive,
    },
  });
  await logActivity(req, {
    adminId: admin.id,
    action: 'category.updated',
    entityType: 'category',
    entityId: id,
    before: { name: existing.name, isActive: existing.isActive },
    after: { name: updated.name, isActive: updated.isActive },
  });
  return updated;
}

/** Soft delete. Refuses while products or subcategories still point at it. */
export async function deleteCategory(admin: AuthedAdmin, id: string, req: Request) {
  const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw AppError.notFound('Category');
  const [products, children] = await Promise.all([
    prisma.product.count({ where: { categoryId: id, deletedAt: null } }),
    prisma.category.count({ where: { parentId: id, deletedAt: null } }),
  ]);
  if (children) throw AppError.conflict('Delete or move its subcategories first');
  if (products) {
    throw AppError.conflict(
      `${products} product${products === 1 ? ' is' : 's are'} still in this category. Move ${products === 1 ? 'it' : 'them'} first.`,
    );
  }
  await prisma.category.update({
    where: { id },
    data: { deletedAt: new Date(), slug: `${existing.slug}--deleted-${Date.now()}` },
  });
  await logActivity(req, {
    adminId: admin.id,
    action: 'category.deleted',
    entityType: 'category',
    entityId: id,
    before: { name: existing.name },
  });
}

/** Saves a new order for siblings. All ids must share one parent. */
export async function reorderCategories(ids: string[]) {
  const rows = await prisma.category.findMany({ where: { id: { in: ids }, deletedAt: null } });
  if (rows.length !== ids.length) throw AppError.badRequest('Some categories no longer exist');
  if (new Set(rows.map((r) => r.parentId)).size > 1) {
    throw AppError.badRequest('Only categories under the same parent can be reordered together');
  }
  await prisma.$transaction(
    ids.map((id, position) => prisma.category.update({ where: { id }, data: { position } })),
  );
}
