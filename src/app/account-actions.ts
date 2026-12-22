"use server";

import { Prisma } from "@/generated/prisma/client";
import { redirect } from "next/navigation";
import { digest, hashPassword, verifyPassword } from "@/lib/credentials";
import { db } from "@/lib/db";
import { emailSchema, passwordSchema, profileFields, profileSchema, type FormState } from "@/lib/forms";
import { legalEdition } from "@/lib/legal";
import { allowAttempt } from "@/lib/limits";
import { consumeAccountLink, mailConfig, sendAccountLink } from "@/lib/mail";
import { endSession, requireCustomer, startSession } from "@/lib/session";
import { syncMember } from "@/lib/control-sync";

const invalid = { message: "Revisá los datos e intentá de nuevo." };
const limited = { message: "Hubo demasiados intentos. Probá de nuevo más tarde." };
const genericMail = { ok: true, message: "Si corresponde, vas a recibir un enlace en tu email." };

async function activeBranch(id: string | null) {
  return !id || !!(await db.branch.findFirst({ where: { id, active: true }, select: { id: true } }));
}

async function validFavorite(barberId: string | null, branchId: string | null) {
  if (!barberId) return true;
  return !!(await db.barber.findFirst({ where: { id: barberId, branchId: branchId ?? undefined, active: true, branch: { active: true } }, select: { id: true } }));
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  const password = passwordSchema.safeParse(form.get("password"));
  const profile = profileSchema.safeParse(profileFields(form));
  const legal = legalEdition();
  if (!legal) return { message: "El registro todavía no está habilitado." };
  if (!email.success || !password.success || !profile.success || !profile.data.phone || !profile.data.birthDate || form.get("legal") !== legal.version) return invalid;
  if (!await allowAttempt("register", email.data, 4)) return limited;
  if (!await activeBranch(profile.data.preferredBranchId)) return { message: "Elegí una sucursal disponible." };
  if (!await validFavorite(profile.data.favoriteBarberId, profile.data.preferredBranchId)) return { message: "Elegí un barbero disponible en tu sucursal." };
  const now = new Date();
  let user;
  try {
    user = await db.user.create({
      data: { email: email.data, passwordHash: await hashPassword(password.data), profile: { create: {
        ...profile.data, legalVersion: legal.version, legalAcceptedAt: now,
        promotionalConsentAt: form.get("marketing") === "on" ? now : null
      } } },
      select: { id: true, email: true }
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") redirect("/ingresar?alta=1");
    throw error;
  }
  await syncMember(user.id);
  await sendAccountLink(user, "VERIFY_EMAIL").catch(() => console.warn("No se pudo enviar el email de verificación"));
  redirect("/ingresar?alta=1");
}

async function signIn(form: FormData, admin: boolean): Promise<FormState> {
  const email = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  const password = passwordSchema.safeParse(form.get("password"));
  if (!email.success || !password.success) return { message: "Email o contraseña incorrectos." };
  if (!await allowAttempt(admin ? "admin-login" : "login", email.data, 8)) return limited;
  const user = await db.user.findUnique({ where: { email: email.data } });
  const valid = await verifyPassword(password.data, user?.passwordHash ?? undefined);
  if (!valid || !user?.active || (admin ? user.role !== "ADMIN" : user.role !== "CUSTOMER")) {
    return { message: "Email o contraseña incorrectos." };
  }
  await endSession();
  if (!await startSession(user.id, user.passwordHash ?? undefined)) return { message: "Email o contraseña incorrectos." };
  if (!admin && user.memberSyncState !== "SYNCED") await syncMember(user.id);
  redirect(admin ? "/admin" : "/club");
}

export async function login(_: FormState, form: FormData) { return signIn(form, false); }
export async function loginAdmin(_: FormState, form: FormData) { return signIn(form, true); }

export async function logout() {
  await endSession();
  redirect("/");
}

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireCustomer();
  const profile = profileSchema.safeParse(profileFields(form));
  if (!profile.success) return invalid;
  if (!await activeBranch(profile.data.preferredBranchId)) return { message: "Elegí una sucursal disponible." };
  if (!await validFavorite(profile.data.favoriteBarberId, profile.data.preferredBranchId)) return { message: "Elegí un barbero disponible en tu sucursal." };
  await db.profile.update({ where: { userId: user.id }, data: {
    ...profile.data, promotionalConsentAt: form.get("marketing") === "on"
      ? user.profile.promotionalConsentAt ?? new Date() : null
  } });
  await db.user.update({ where: { id: user.id }, data: { memberSyncState: "PENDING", memberSyncedAt: null } });
  await syncMember(user.id);
  return { message: "Tu perfil se guardó.", ok: true };
}

async function requestLink(form: FormData, purpose: "VERIFY_EMAIL" | "RESET_PASSWORD"): Promise<FormState> {
  const email = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  if (!mailConfig() || !email.success || !await allowAttempt(purpose, email.data, 3)) return genericMail;
  const user = await db.user.findUnique({ where: { email: email.data } });
  if (user?.active && (purpose === "RESET_PASSWORD" || (user.role === "CUSTOMER" && !user.emailVerifiedAt))) {
    await sendAccountLink(user, purpose).catch(() => console.warn("No se pudo enviar un enlace de cuenta"));
  }
  return genericMail;
}

export async function requestReset(_: FormState, form: FormData) { return requestLink(form, "RESET_PASSWORD"); }
export async function requestVerification(_: FormState, form: FormData) { return requestLink(form, "VERIFY_EMAIL"); }

export async function verifyEmail(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  if (!await consumeAccountLink(token, "VERIFY_EMAIL")) return { message: "El enlace venció o ya se usó." };
  redirect("/ingresar?verificado=1");
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = passwordSchema.safeParse(form.get("password"));
  if (!password.success) return { message: "Ingresá una contraseña válida." };
  if (!/^[\w-]{43}$/.test(token)) return invalid;
  if (!await allowAttempt("reset-token", token, 5)) return limited;
  if (!await db.authToken.findFirst({ where: { tokenHash: digest(token),
    purpose: "RESET_PASSWORD", expiresAt: { gt: new Date() } }, select: { tokenHash: true } })) {
    return { message: "El enlace venció o ya se usó." };
  }
  if (!await consumeAccountLink(token, "RESET_PASSWORD", await hashPassword(password.data))) {
    return { message: "El enlace venció o ya se usó." };
  }
  redirect("/ingresar?cambio=1");
}
