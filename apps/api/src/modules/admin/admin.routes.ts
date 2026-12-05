import { Router, type Response } from 'express';
import { z } from 'zod';
import {
  changePasswordSchema,
  createAdminSchema,
  loginSchema,
  paginationQuery,
  updateAdminSchema,
  uuidParam,
  type AdminProfile,
  type AuthResponse,
} from '@avenzo/shared';
import { validate } from '../../middleware/validate.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { currentAdmin, requireAdmin, requirePermission } from '../../middleware/auth.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from '../../lib/cookies.js';
import { endSession, type IssuedSession } from '../../lib/sessions.js';
import * as adminAuth from './admin-auth.service.js';
import * as team from './team.service.js';
import { catalogRouter } from '../catalog/catalog.routes.js';
import { adminUploadRouter } from '../media/media.routes.js';

export const adminRouter = Router();

function sendAuth(
  res: Response,
  result: {
    user: AdminProfile;
    session: IssuedSession;
    access: { token: string; expiresIn: number };
  },
) {
  setRefreshCookie(res, 'admin', result.session.refreshToken, result.session.expiresAt);
  const body: AuthResponse<AdminProfile> = {
    accessToken: result.access.token,
    expiresIn: result.access.expiresIn,
    user: result.user,
  };
  res.json(body);
}

// ── Admin sessions (public) ──
adminRouter.post('/auth/login', authLimiter, validate({ body: loginSchema }), async (req, res) => {
  sendAuth(res, await adminAuth.login(req.body, req));
});

adminRouter.post('/auth/refresh', async (req, res) => {
  try {
    sendAuth(res, await adminAuth.refresh(readRefreshCookie(req, 'admin'), req));
  } catch (err) {
    clearRefreshCookie(res, 'admin');
    throw err;
  }
});

adminRouter.post('/auth/logout', async (req, res) => {
  await endSession('admin', readRefreshCookie(req, 'admin'));
  clearRefreshCookie(res, 'admin');
  res.status(204).end();
});

// ── Everything below needs a signed-in admin ──
adminRouter.use(requireAdmin);

adminRouter.get('/me', async (_req, res) => {
  res.json(await adminAuth.getProfile(currentAdmin(res).id));
});

adminRouter.patch(
  '/me',
  validate({ body: z.object({ name: z.string().trim().min(2).max(80) }) }),
  async (req, res) => {
    res.json(await adminAuth.updateProfile(currentAdmin(res).id, req.body.name));
  },
);

adminRouter.patch('/me/password', validate({ body: changePasswordSchema }), async (req, res) => {
  sendAuth(res, await adminAuth.changePassword(currentAdmin(res).id, req.body, req));
});

adminRouter.get('/admins', requirePermission('admins.manage'), async (_req, res) => {
  res.json(await team.listAdmins());
});

adminRouter.post(
  '/admins',
  requirePermission('admins.manage'),
  validate({ body: createAdminSchema }),
  async (req, res) => {
    res.status(201).json(await team.createAdmin(currentAdmin(res), req.body, req));
  },
);

adminRouter.patch(
  '/admins/:id',
  requirePermission('admins.manage'),
  validate({ params: uuidParam, body: updateAdminSchema }),
  async (req, res) => {
    res.json(await team.updateAdmin(currentAdmin(res), res.locals.params.id, req.body, req));
  },
);

adminRouter.get('/roles', requirePermission('admins.manage'), async (_req, res) => {
  res.json(await team.listRoles());
});

adminRouter.get(
  '/activity-logs',
  requirePermission('logs.read'),
  validate({ query: paginationQuery }),
  async (_req, res) => {
    const { page, limit } = res.locals.query as z.infer<typeof paginationQuery>;
    res.json(await team.listActivity(page, limit));
  },
);

adminRouter.use(catalogRouter);
adminRouter.use(adminUploadRouter);
