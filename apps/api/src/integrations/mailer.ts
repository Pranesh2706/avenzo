import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

export interface MailMessage {
  to: string;
  subject: string;
  template: string;
  text: string;
  meta?: Record<string, unknown>;
}

/**
 * Sends an email. Phase 1 uses a development transport that prints the email
 * to the API terminal (look for "EMAIL"). Phase 5 swaps in real SMTP delivery
 * without changing any caller.
 */
export async function sendMail(message: MailMessage): Promise<void> {
  logger.info(
    { to: message.to, subject: message.subject },
    `EMAIL (development transport)\n----\n${message.text}\n----`,
  );
  await prisma.emailLog.create({
    data: {
      toEmail: message.to,
      template: message.template,
      subject: message.subject,
      status: 'sent',
      sentAt: new Date(),
      meta: { transport: 'console', ...message.meta },
    },
  });
}
