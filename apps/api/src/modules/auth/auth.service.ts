import type { Request } from 'express';
import type { LoginInput, RegisterInput, ResetPasswordInput } from '@avenzo/shared';
import { prisma } from '../../lib/prisma.js';
import {
  burnPasswordCheck,
  hashPassword,
  randomToken,
  sha256,
  verifyPassword,
} from '../../lib/crypto.js';
import { signAccessToken } from '../../lib/jwt.js';
import { endAllSessions, rotateSession, startSession } from '../../lib/sessions.js';
import { sendMail } from '../../integrations/mailer.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { toCustomerProfile } from './customer.mapper.js';
import { Prisma } from '../../generated/prisma/client.js';

const RESET_TTL_MINUTES = 30;
const wrongCredentials = () => AppError.unauthenticated('Email or password is incorrect');

async function issue(userId: string, req: Request) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const session = await startSession('customer', user.id, req);
  return { user: toCustomerProfile(user), session, access: signAccessToken('customer', user.id) };
}

export async function register(input: RegisterInput, req: Request) {
  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
      },
    });
    return issue(user.id, req);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw AppError.conflict('An account with this email already exists. Try signing in.');
    }
    throw err;
  }
}

export async function login(input: LoginInput, req: Request) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    await burnPasswordCheck(input.password);
    throw wrongCredentials();
  }
  if (!(await verifyPassword(user.passwordHash, input.password))) throw wrongCredentials();
  if (user.status !== 'active')
    throw AppError.forbidden('This account is not active. Please contact support.');
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return issue(user.id, req);
}

export async function refresh(refreshToken: string | undefined, req: Request) {
  const { ownerId, session } = await rotateSession('customer', refreshToken, req);
  const user = await prisma.user.findUnique({ where: { id: ownerId } });
  if (!user || user.status !== 'active') throw AppError.unauthenticated();
  return { user: toCustomerProfile(user), session, access: signAccessToken('customer', user.id) };
}

/** Always succeeds from the caller's view, so it never reveals which emails are registered. */
export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.status !== 'active') return;

  const token = randomToken();
  await prisma.$transaction([
    prisma.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000),
      },
    }),
  ]);

  const link = `${env.STOREFRONT_URL}/reset-password?token=${token}`;
  await sendMail({
    to: user.email,
    subject: 'Reset your Avenzo password',
    template: 'password-reset',
    text: `Hi ${user.name},\n\nUse this link to choose a new password. It works once and expires in ${RESET_TTL_MINUTES} minutes:\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
  });
}

export async function resetPassword(input: ResetPasswordInput) {
  const reset = await prisma.passwordReset.findUnique({
    where: { tokenHash: sha256(input.token) },
  });
  if (!reset || reset.usedAt || reset.expiresAt.getTime() <= Date.now()) {
    throw AppError.badRequest(
      'This reset link is invalid or has expired. Please request a new one.',
    );
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: reset.userId },
      data: { passwordHash: await hashPassword(input.password) },
    }),
    prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
  ]);
  await endAllSessions('customer', reset.userId);
}
