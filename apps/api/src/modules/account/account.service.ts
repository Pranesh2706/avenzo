import type { Request } from 'express';
import type {
  AddressInput,
  ChangePasswordInput,
  UpdateAddressInput,
  UpdateProfileInput,
} from '@avenzo/shared';
import { prisma } from '../../lib/prisma.js';
import { hashPassword, verifyPassword } from '../../lib/crypto.js';
import { endAllSessions, startSession } from '../../lib/sessions.js';
import { signAccessToken } from '../../lib/jwt.js';
import { AppError } from '../../utils/AppError.js';
import { toAddress, toCustomerProfile } from '../auth/customer.mapper.js';

const MAX_ADDRESSES = 10;

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw AppError.notFound('Account');
  return toCustomerProfile(user);
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.phone !== undefined && { phone: input.phone || null }),
    },
  });
  return toCustomerProfile(user);
}

/** Changes the password, signs out every other device, and starts a fresh session here. */
export async function changePassword(userId: string, input: ChangePasswordInput, req: Request) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(user.passwordHash, input.currentPassword))) {
    throw AppError.badRequest('Current password is incorrect', [
      { path: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(input.newPassword) },
  });
  await endAllSessions('customer', userId);
  return {
    session: await startSession('customer', userId, req),
    access: signAccessToken('customer', userId),
  };
}

export async function listAddresses(userId: string) {
  const rows = await prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  return rows.map(toAddress);
}

const clean = (input: UpdateAddressInput) => ({
  ...input,
  ...(input.line2 !== undefined && { line2: input.line2 || null }),
  ...(input.landmark !== undefined && { landmark: input.landmark || null }),
});

export async function createAddress(userId: string, input: AddressInput) {
  return prisma.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId } });
    if (count >= MAX_ADDRESSES)
      throw AppError.badRequest(`You can save up to ${MAX_ADDRESSES} addresses`);
    const isDefault = count === 0 || input.isDefault === true;
    if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    const row = await tx.address.create({
      data: {
        ...clean(input),
        fullName: input.fullName,
        phone: input.phone,
        line1: input.line1,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        userId,
        isDefault,
      },
    });
    return toAddress(row);
  });
}

export async function updateAddress(userId: string, id: string, input: UpdateAddressInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({ where: { id, userId } });
    if (!existing) throw AppError.notFound('Address');
    if (input.isDefault === true) {
      await tx.address.updateMany({
        where: { userId, id: { not: id } },
        data: { isDefault: false },
      });
    }
    // The default address can only change by choosing another one as default.
    const isDefault = existing.isDefault ? true : (input.isDefault ?? false);
    const row = await tx.address.update({ where: { id }, data: { ...clean(input), isDefault } });
    return toAddress(row);
  });
}

export async function deleteAddress(userId: string, id: string) {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({ where: { id, userId } });
    if (!existing) throw AppError.notFound('Address');
    await tx.address.delete({ where: { id } });
    if (existing.isDefault) {
      const next = await tx.address.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
}
