import { z } from 'zod';
import { email, password } from './auth.js';

export const createAdminSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name').max(80),
  email,
  password,
  roleId: z.uuid('Choose a role'),
});
export type CreateAdminInput = z.infer<typeof createAdminSchema>;

export const updateAdminSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    roleId: z.uuid(),
    isActive: z.boolean(),
  })
  .partial();
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>;
