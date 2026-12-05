import { z } from 'zod';
import { indianPhone, pincode } from './common.js';

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name').max(80),
  phone: indianPhone,
  line1: z.string().trim().min(3, 'Enter the house and street').max(120),
  line2: z.string().trim().max(120).optional().or(z.literal('')),
  landmark: z.string().trim().max(80).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'Enter the city').max(60),
  state: z.string().trim().min(2, 'Choose a state').max(60),
  pincode,
  isDefault: z.boolean().optional(),
});

export const updateAddressSchema = addressSchema.partial();
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
