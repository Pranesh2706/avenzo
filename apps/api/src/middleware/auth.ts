import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Permission } from '@avenzo/shared';
import { verifyAccessToken, type Audience } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

function bearer(req: Request): string {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw AppError.unauthenticated();
  return token;
}

function requireAudience(aud: Audience): RequestHandler {
  return (req, res, next) => {
    res.locals.authId = verifyAccessToken(aud, bearer(req));
    next();
  };
}

/** Shopper must be signed in. Sets res.locals.authId to the user id. */
export const requireCustomer = requireAudience('customer');

export interface AuthedAdmin {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  permissions: Set<Permission>;
}

/**
 * Admin must be signed in and active. Permissions are read fresh on every
 * request, so a role change or deactivation takes effect immediately.
 */
export const requireAdmin: RequestHandler = async (req, res, next) => {
  const id = verifyAccessToken('admin', bearer(req));
  const admin = await prisma.adminUser.findUnique({
    where: { id },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  if (!admin || !admin.isActive) throw AppError.unauthenticated('Your admin access has ended.');
  const authed: AuthedAdmin = {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    roleId: admin.roleId,
    roleName: admin.role.name,
    permissions: new Set(admin.role.permissions.map((rp) => rp.permission.key as Permission)),
  };
  res.locals.admin = authed;
  next();
};

/** Use after requireAdmin. Passes if the admin has every listed permission. */
export function requirePermission(...needed: Permission[]): RequestHandler {
  return (_req: Request, res: Response, next: NextFunction) => {
    const admin = currentAdmin(res);
    if (!needed.every((p) => admin.permissions.has(p))) throw AppError.forbidden();
    next();
  };
}

export function currentUserId(res: Response): string {
  const id: unknown = res.locals.authId;
  if (typeof id !== 'string') throw AppError.unauthenticated();
  return id;
}

export function currentAdmin(res: Response): AuthedAdmin {
  const admin = res.locals.admin as AuthedAdmin | undefined;
  if (!admin) throw AppError.unauthenticated();
  return admin;
}
