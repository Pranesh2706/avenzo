import { Router } from 'express';
import {
  addressSchema,
  changePasswordSchema,
  updateAddressSchema,
  updateProfileSchema,
  uuidParam,
  type AuthResponse,
  type CustomerProfile,
} from '@avenzo/shared';
import { requireCustomer, currentUserId } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { setRefreshCookie } from '../../lib/cookies.js';
import * as account from './account.service.js';

export const accountRouter = Router();
accountRouter.use(requireCustomer);

accountRouter.get('/', async (_req, res) => {
  res.json(await account.getProfile(currentUserId(res)));
});

accountRouter.patch('/', validate({ body: updateProfileSchema }), async (req, res) => {
  res.json(await account.updateProfile(currentUserId(res), req.body));
});

accountRouter.patch('/password', validate({ body: changePasswordSchema }), async (req, res) => {
  const userId = currentUserId(res);
  const { session, access } = await account.changePassword(userId, req.body, req);
  setRefreshCookie(res, 'customer', session.refreshToken, session.expiresAt);
  const body: AuthResponse<CustomerProfile> = {
    accessToken: access.token,
    expiresIn: access.expiresIn,
    user: await account.getProfile(userId),
  };
  res.json(body);
});

accountRouter.get('/addresses', async (_req, res) => {
  res.json(await account.listAddresses(currentUserId(res)));
});

accountRouter.post('/addresses', validate({ body: addressSchema }), async (req, res) => {
  res.status(201).json(await account.createAddress(currentUserId(res), req.body));
});

accountRouter.patch(
  '/addresses/:id',
  validate({ params: uuidParam, body: updateAddressSchema }),
  async (req, res) => {
    res.json(await account.updateAddress(currentUserId(res), res.locals.params.id, req.body));
  },
);

accountRouter.delete('/addresses/:id', validate({ params: uuidParam }), async (_req, res) => {
  await account.deleteAddress(currentUserId(res), res.locals.params.id);
  res.status(204).end();
});
