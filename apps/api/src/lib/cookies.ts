import type { CookieOptions, Request, Response } from 'express';
import { env, isProd } from '../config/env.js';
import type { Audience } from './jwt.js';

/**
 * Refresh tokens live only in httpOnly cookies scoped to the refresh endpoints,
 * so page scripts cannot read them and other API calls never send them.
 */
const CONFIG = {
  customer: { name: 'avz_rt', path: '/api/v1/auth', days: () => env.CUSTOMER_SESSION_DAYS },
  admin: { name: 'avz_admin_rt', path: '/api/v1/admin/auth', days: () => env.ADMIN_SESSION_DAYS },
} as const;

function options(aud: Audience): CookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: CONFIG[aud].path,
  };
}

export function setRefreshCookie(res: Response, aud: Audience, token: string, expiresAt: Date) {
  res.cookie(CONFIG[aud].name, token, { ...options(aud), expires: expiresAt });
}

export function clearRefreshCookie(res: Response, aud: Audience) {
  res.clearCookie(CONFIG[aud].name, options(aud));
}

export function readRefreshCookie(req: Request, aud: Audience): string | undefined {
  const value: unknown = req.cookies?.[CONFIG[aud].name];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function sessionDays(aud: Audience): number {
  return CONFIG[aud].days();
}
