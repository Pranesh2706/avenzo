import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export type Audience = 'customer' | 'admin';

const ISSUER = 'avenzo-api';

const secretFor = (aud: Audience) =>
  aud === 'admin' ? env.ADMIN_JWT_ACCESS_SECRET : env.JWT_ACCESS_SECRET;

/** Short-lived access token. Customer and admin tokens use different secrets and audiences. */
export function signAccessToken(
  aud: Audience,
  subject: string,
): { token: string; expiresIn: number } {
  const expiresIn = env.ACCESS_TOKEN_TTL_MINUTES * 60;
  const token = jwt.sign({}, secretFor(aud), {
    subject,
    audience: aud,
    issuer: ISSUER,
    expiresIn,
    algorithm: 'HS256',
  });
  return { token, expiresIn };
}

/** Returns the user or admin id inside a valid token, or throws 401. */
export function verifyAccessToken(aud: Audience, token: string): string {
  try {
    const payload = jwt.verify(token, secretFor(aud), {
      audience: aud,
      issuer: ISSUER,
      algorithms: ['HS256'],
    });
    if (typeof payload === 'string' || !payload.sub) throw new Error('No subject');
    return payload.sub;
  } catch {
    throw AppError.unauthenticated('Your session has expired. Please sign in again.');
  }
}
