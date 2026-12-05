import path from 'node:path';
import express, { Router } from 'express';
import multer from 'multer';
import { requirePermission } from '../../middleware/auth.js';
import { AppError } from '../../utils/AppError.js';
import { MAX_UPLOAD_BYTES, storeImage, uploadRoot } from './media.service.js';

/** Public, cacheable image files saved by the local storage driver. */
export const mediaRouter = Router();
mediaRouter.use(
  express.static(uploadRoot, {
    index: false,
    dotfiles: 'deny',
    immutable: true,
    maxAge: '365d',
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      // Seed artwork is SVG: never let it run as a page.
      if (path.extname(filePath) === '.svg')
        res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
    },
  }),
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
});

/** Admin image upload (mounted under /admin, after requireAdmin). */
export const adminUploadRouter = Router();
adminUploadRouter.post(
  '/uploads',
  requirePermission('products.write'),
  (req, res, next) =>
    upload.single('file')(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        return next(
          AppError.badRequest(
            err.code === 'LIMIT_FILE_SIZE'
              ? 'Images must be 5 MB or smaller'
              : 'Upload one image at a time',
          ),
        );
      }
      next(err);
    }),
  async (req, res) => {
    if (!req.file) throw AppError.badRequest('Choose an image to upload');
    res.status(201).json(await storeImage(req.file.buffer));
  },
);
