import { Router } from 'express';
import type { z } from 'zod';
import {
  bulkProductSchema,
  categoryInputSchema,
  productInputSchema,
  productListQuery,
  reorderCategoriesSchema,
  uuidParam,
} from '@avenzo/shared';
import { validate } from '../../middleware/validate.js';
import { currentAdmin, requirePermission } from '../../middleware/auth.js';
import * as categories from './category.service.js';
import * as products from './product.service.js';

/** Catalog management for the admin panel. Mounted under /admin after requireAdmin. */
export const catalogRouter = Router();

const canRead = requirePermission('products.read');
const canWrite = requirePermission('products.write');
const canManageCategories = requirePermission('catalog.write');

// Categories: anyone who can see products can see the tree (the product form needs it).
catalogRouter.get('/categories', canRead, async (_req, res) => {
  res.json(await categories.categoryTree());
});
catalogRouter.post(
  '/categories',
  canManageCategories,
  validate({ body: categoryInputSchema }),
  async (req, res) => {
    res.status(201).json(await categories.createCategory(currentAdmin(res), req.body, req));
  },
);
catalogRouter.put(
  '/categories/order',
  canManageCategories,
  validate({ body: reorderCategoriesSchema }),
  async (req, res) => {
    await categories.reorderCategories(req.body.ids);
    res.status(204).end();
  },
);
catalogRouter.patch(
  '/categories/:id',
  canManageCategories,
  validate({ params: uuidParam, body: categoryInputSchema }),
  async (req, res) => {
    res.json(
      await categories.updateCategory(currentAdmin(res), res.locals.params.id, req.body, req),
    );
  },
);
catalogRouter.delete(
  '/categories/:id',
  canManageCategories,
  validate({ params: uuidParam }),
  async (req, res) => {
    await categories.deleteCategory(currentAdmin(res), res.locals.params.id, req);
    res.status(204).end();
  },
);

// Products
catalogRouter.get(
  '/products',
  canRead,
  validate({ query: productListQuery }),
  async (_req, res) => {
    res.json(await products.listProducts(res.locals.query as z.output<typeof productListQuery>));
  },
);
catalogRouter.get('/products/counts', canRead, async (_req, res) => {
  res.json(await products.statusCounts());
});
catalogRouter.post(
  '/products/bulk',
  canWrite,
  validate({ body: bulkProductSchema }),
  async (req, res) => {
    res.json(await products.bulkProducts(currentAdmin(res), req.body, req));
  },
);
catalogRouter.get('/products/:id', canRead, validate({ params: uuidParam }), async (_req, res) => {
  res.json(await products.getProduct(res.locals.params.id));
});
catalogRouter.post(
  '/products',
  canWrite,
  validate({ body: productInputSchema }),
  async (req, res) => {
    res.status(201).json(await products.createProduct(currentAdmin(res), req.body, req));
  },
);
catalogRouter.put(
  '/products/:id',
  canWrite,
  validate({ params: uuidParam, body: productInputSchema }),
  async (req, res) => {
    res.json(await products.updateProduct(currentAdmin(res), res.locals.params.id, req.body, req));
  },
);
catalogRouter.post(
  '/products/:id/duplicate',
  canWrite,
  validate({ params: uuidParam }),
  async (req, res) => {
    res
      .status(201)
      .json(await products.duplicateProduct(currentAdmin(res), res.locals.params.id, req));
  },
);
catalogRouter.delete(
  '/products/:id',
  canWrite,
  validate({ params: uuidParam }),
  async (req, res) => {
    await products.deleteProduct(currentAdmin(res), res.locals.params.id, req);
    res.status(204).end();
  },
);
