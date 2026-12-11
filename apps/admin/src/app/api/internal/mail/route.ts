import { createHash, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { z } from 'zod';

export const runtime = 'nodejs';

const message = z.object({
  to: z.string().email().max(254),
  subject: z.string().min(1).max(250).regex(/^[^\r\n]+$/),
  text: z.string().min(1).max(100_000),
  html: z.string().min(1).max(750_000),
}).strict();

const digest = (value: string) => createHash('sha256').update(value).digest();
const empty = (status: number) => new Response(null, { status });

// Only the commerce API holds this credential. Never accept transport settings,
// sender addresses, attachments or extra recipients from the request.
export async function POST(request: Request) {
  const token = process.env.MAIL_API_TOKEN;
  const auth = request.headers.get('authorization') || '';
  if (!token || !timingSafeEqual(digest(auth), digest(`Bearer ${token}`))) return empty(401);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return empty(503);
  const body = await request.json().catch(() => null);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    requireTLS: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    // Authenticate without sending mail during deployment checks.
    if (body?.verify === true) {
      await transport.verify();
      return empty(204);
    }
    const payload = message.safeParse(body);
    if (!payload.success) return empty(400);
    const otp = payload.data.subject === 'Your commerce verification code';
    const address = otp ? process.env.MAIL_FROM_AUTH : process.env.MAIL_FROM_ORDERS;
    await transport.sendMail({
      ...payload.data,
      from: { name: process.env.MAIL_FROM_NAME || 'Crabtile Shop', address: address || user },
      replyTo: otp ? process.env.MAIL_REPLY_TO_SUPPORT : process.env.MAIL_REPLY_TO_ORDERS,
    });
    return empty(204);
  } catch {
    return empty(502);
  } finally {
    transport.close();
  }
}
