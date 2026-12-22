import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/forms";
import { legalEdition } from "@/lib/legal";
import { consumeGoogleState, exchangeGoogleCode, fetchGoogleProfile, googleAuthConfigured } from "@/lib/google-auth";
import { syncMember } from "@/lib/control-sync";
import { endSession, startSession } from "@/lib/session";

export const dynamic = "force-dynamic";

function redirectTo(path: string, request: Request) {
  return NextResponse.redirect(new URL(path, request.url));
}

function splitName(profile: { given_name?: string; family_name?: string; name?: string }) {
  const firstName = profile.given_name?.trim() || profile.name?.trim()?.split(/\s+/)[0] || "Usuario";
  const lastName = profile.family_name?.trim() || profile.name?.trim()?.split(/\s+/).slice(1).join(" ") || "Kairos";
  return { firstName, lastName };
}

export async function GET(request: Request) {
  if (!googleAuthConfigured()) return redirectTo("/ingresar?google=no-configurado", request);
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (error) return redirectTo("/ingresar?google=cancelado", request);
  if (!code || !state) return redirectTo("/ingresar?google=error", request);

  const mode = await consumeGoogleState(state);
  if (!mode) return redirectTo("/ingresar?google=estado-invalido", request);
  const accessToken = await exchangeGoogleCode(code);
  const googleProfile = accessToken ? await fetchGoogleProfile(accessToken) : null;
  const parsedEmail = googleProfile ? emailSchema.safeParse(googleProfile.email.trim()) : null;
  if (!googleProfile || !parsedEmail?.success) return redirectTo("/ingresar?google=error", request);

  let user = await db.user.findUnique({ where: { googleSubject: googleProfile.sub }, include: { profile: true } });
  if (!user) {
    user = await db.user.findUnique({ where: { email: parsedEmail.data }, include: { profile: true } });
    if (user) {
      if (user.role !== "CUSTOMER") return redirectTo("/ingresar?google=admin", request);
      if (user.googleSubject && user.googleSubject !== googleProfile.sub) return redirectTo("/ingresar?google=cuenta-vinculada", request);
      user = await db.user.update({
        where: { id: user.id },
        data: { googleSubject: googleProfile.sub, emailVerifiedAt: user.emailVerifiedAt ?? new Date() },
        include: { profile: true }
      });
    }
  }

  if (!user) {
    if (mode === "login") return redirectTo("/ingresar?google=no-encontrada", request);
    const legal = legalEdition();
    if (!legal) return redirectTo("/registro?google=no-configurado", request);
    const now = new Date();
    const name = splitName(googleProfile);
    try {
      user = await db.user.create({
        data: {
          email: parsedEmail.data, passwordHash: null, googleSubject: googleProfile.sub, emailVerifiedAt: now,
          profile: { create: {
            firstName: name.firstName, lastName: name.lastName, phone: null, birthDate: null,
            legalVersion: legal.version, legalAcceptedAt: now
          } }
        },
        include: { profile: true }
      });
    } catch (caught) {
      if (caught instanceof Prisma.PrismaClientKnownRequestError && caught.code === "P2002") return redirectTo("/ingresar?google=cuenta-existente", request);
      throw caught;
    }
  }

  if (user.role !== "CUSTOMER" || !user.active) return redirectTo("/ingresar?google=error", request);
  await endSession();
  if (!await startSession(user.id)) return redirectTo("/ingresar?google=error", request);
  if (user.memberSyncState !== "SYNCED") await syncMember(user.id);
  return redirectTo("/club", request);
}