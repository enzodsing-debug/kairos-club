import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/forms";
import { legalEdition } from "@/lib/legal";
import { consumeGoogleState, exchangeGoogleCode, fetchGoogleProfile, googleAuthConfigured } from "@/lib/google-auth";
import { syncMember } from "@/lib/control-sync";
import { endSession, startSession } from "@/lib/session";
import { resolveGoogleCustomer } from "@/lib/google-account";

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

  if (!await consumeGoogleState(state)) return redirectTo("/ingresar?google=estado-invalido", request);
  const accessToken = await exchangeGoogleCode(code);
  const googleProfile = accessToken ? await fetchGoogleProfile(accessToken) : null;
  const parsedEmail = googleProfile ? emailSchema.safeParse(googleProfile.email.trim()) : null;
  if (!googleProfile || !parsedEmail?.success) return redirectTo("/ingresar?google=error", request);

  const { user, error: accountError } = await resolveGoogleCustomer({
    subject: googleProfile.sub, email: parsedEmail.data, ...splitName(googleProfile),
  }, legalEdition(), db);
  if (accountError || !user) return redirectTo(`/ingresar?google=${accountError ?? "error"}`, request);

  if (user.role !== "CUSTOMER" || !user.active) return redirectTo("/ingresar?google=error", request);
  await endSession();
  if (!await startSession(user.id)) return redirectTo("/ingresar?google=error", request);
  if (user.memberSyncState !== "SYNCED") await syncMember(user.id);
  return redirectTo("/club", request);
}
