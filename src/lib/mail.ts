import type { TokenPurpose } from "../generated/prisma/client";
import nodemailer from "nodemailer";
import { digest, newToken } from "./credentials";
import { db } from "./db";

export function mailConfig() {
  const { APP_URL, SMTP_URL, MAIL_FROM } = process.env;
  if (!APP_URL || !SMTP_URL || !MAIL_FROM) return null;
  try {
    const origin = new URL(APP_URL);
    if (origin.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && origin.protocol === "http:")) return null;
    const smtp = new URL(SMTP_URL);
    if (!smtp.hostname || !["smtp:", "smtps:"].includes(smtp.protocol)) return null;
    const secure = smtp.protocol === "smtps:";
    return {
      origin: origin.origin, from: MAIL_FROM,
      smtp: {
        host: smtp.hostname, port: smtp.port ? Number(smtp.port) : secure ? 465 : 587, secure, requireTLS: !secure,
        auth: smtp.username ? { user: decodeURIComponent(smtp.username), pass: decodeURIComponent(smtp.password) } : undefined,
        connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 7000, disableFileAccess: true, disableUrlAccess: true
      }
    };
  } catch {
    return null;
  }
}

export async function sendAccountLink(user: { id: string; email: string }, purpose: TokenPurpose) {
  const config = mailConfig();
  if (!config) return;
  const token = newToken();
  const verify = purpose === "VERIFY_EMAIL";
  const link = new URL(verify ? "/verificar" : "/restablecer", config.origin);
  link.searchParams.set("token", token);
  await db.authToken.create({ data: {
    userId: user.id, tokenHash: digest(token), purpose,
    expiresAt: new Date(Date.now() + (verify ? 24 * 60 : 30) * 60 * 1000)
  } });
  await nodemailer.createTransport(config.smtp).sendMail({
    from: config.from, to: user.email,
    subject: verify ? "Verificá tu email · Kairos Club" : "Restablecé tu contraseña · Kairos Club",
    text: `Abrí este enlace de Kairos Club para continuar: ${link.toString()}\nSi no lo solicitaste, podés ignorar este mensaje.`
  });
}

export async function consumeAccountLink(token: string, purpose: TokenPurpose, passwordHash?: string) {
  if (!/^[\w-]{43}$/.test(token)) return false;
  const tokenHash = digest(token);
  const candidate = await db.authToken.findUnique({ where: { tokenHash }, select: { userId: true } });
  if (!candidate) return false;
  return db.$transaction(async (tx) => {
    const users = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "User" WHERE "id" = ${candidate.userId} AND "active" FOR UPDATE
    `;
    if (users.length === 0) return false;
    const changed = await tx.authToken.deleteMany({ where: { tokenHash, purpose, expiresAt: { gt: new Date() } } });
    if (!changed.count) return false;
    if (purpose === "RESET_PASSWORD" && passwordHash) {
      await tx.user.update({ where: { id: candidate.userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId: candidate.userId } });
    } else {
      await tx.user.update({ where: { id: candidate.userId }, data: { emailVerifiedAt: new Date() } });
    }
    await tx.authToken.deleteMany({ where: { userId: candidate.userId, purpose } });
    return true;
  });
}
