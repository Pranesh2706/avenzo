import { Router, type Response } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type AuthResponse,
  type CustomerProfile,
} from '@avenzo/shared';
import { validate } from '../../middleware/validate.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from '../../lib/cookies.js';
import { endSession, type IssuedSession } from '../../lib/sessions.js';
import * as auth from './auth.service.js';

export const authRouter = Router();

function sendAuth(
  res: Response,
  status: number,
  result: {
    user: CustomerProfile;
    session: IssuedSession;
    access: { token: string; expiresIn: number };
  },
) {
  setRefreshCookie(res, 'customer', result.session.refreshToken, result.session.expiresAt);
  const body: AuthResponse<CustomerProfile> = {
    accessToken: result.access.token,
    expiresIn: result.access.expiresIn,
    user: result.user,
  };
  res.status(status).json(body);
}

authRouter.post('/register', authLimiter, validate({ body: registerSchema }), async (req, res) => {
  sendAuth(res, 201, await auth.register(req.body, req));
});

authRouter.post('/login', authLimiter, validate({ body: loginSchema }), async (req, res) => {
  sendAuth(res, 200, await auth.login(req.body, req));
});

authRouter.post('/refresh', async (req, res) => {
  try {
    sendAuth(res, 200, await auth.refresh(readRefreshCookie(req, 'customer'), req));
  } catch (err) {
    clearRefreshCookie(res, 'customer');
    throw err;
  }
});

authRouter.post('/logout', async (req, res) => {
  await endSession('customer', readRefreshCookie(req, 'customer'));
  clearRefreshCookie(res, 'customer');
  res.status(204).end();
});

authRouter.post(
  '/forgot-password',
  authLimiter,
  validate({ body: forgotPasswordSchema }),
  async (req, res) => {
    await auth.forgotPassword(req.body.email);
    res
      .status(202)
      .json({ message: 'If an account exists for this email, a reset link is on its way.' });
  },
);

authRouter.post(
  '/reset-password',
  authLimiter,
  validate({ body: resetPasswordSchema }),
  async (req, res) => {
    await auth.resetPassword(req.body);
    clearRefreshCookie(res, 'customer');
    res.json({ message: 'Password updated. Please sign in with your new password.' });
  },
);
