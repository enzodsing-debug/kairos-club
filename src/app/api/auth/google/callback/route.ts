import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/forms";
import { legalEdition } from "@/lib/legal";
import { consumeGoogleState, exchangeGoogleCode, fetchGoogleProfile, googleAuthConfigured } from "@/lib/google-auth";
import { syncMember } from "@/lib/control-sync";
import { currentUser, endSession, startSession } from "@/lib/session";
import { linkGoogleCustomer, resolveGoogleCustomer } from "@/lib/google-account";
import { googleLinkSessionMatches } from "@/lib/google-auth-state";

export const dynamic = "force-dynamic";

function redirectTo(path: string, request: Request) {
  return NextResponse.redirect(new URL(path, request.url));
}

function splitName(profile: { given_name?: string; family_name?: string; name?: string }) {
  const fullName = profile.name?.trim().replace(/\s+/g, " ") ?? "";
  const firstName = profile.given_name?.trim() || fullName.split(" ")[0] || "Usuario";
  let lastName = profile.family_name?.trim() ?? "";
  if (!lastName && fullName.toLocaleLowerCase("es").startsWith(`${firstName.toLocaleLowerCase("es")} `)) {
    lastName = fullName.slice(firstName.length).trim();
  }
  return { firstName, lastName };
}

export async function GET(request: Request) {
  if (!googleAuthConfigured()) return redirectTo("/ingresar?google=no-configurado", request);
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const context = state ? await consumeGoogleState(state) : null;
  if (!context) return redirectTo("/ingresar?google=estado-invalido", request);
  const destination = context.mode === "link" ? "/club/perfil" : "/ingresar";
  if (context.mode === "link" && !googleLinkSessionMatches(context, await currentUser())) {
    return redirectTo("/ingresar?google=sesion-vinculacion", request);
  }
  if (error) return redirectTo(`${destination}?google=cancelado`, request);
  if (!code) return redirectTo(`${destination}?google=error`, request);
  const accessToken = await exchangeGoogleCode(code);
  const googleProfile = accessToken ? await fetchGoogleProfile(accessToken) : null;
  const parsedEmail = googleProfile ? emailSchema.safeParse(googleProfile.email.trim()) : null;
  if (!googleProfile || !parsedEmail?.success) return redirectTo(`${destination}?google=error`, request);

  if (context.mode === "link") {
    const linkError = await linkGoogleCustomer(context.userId, {
      subject: googleProfile.sub, email: parsedEmail.data, ...splitName(googleProfile),
    }, db);
    return redirectTo(`/club/perfil?google=${linkError ?? "vinculada"}`, request);
  }

  const { user, error: accountError } = await resolveGoogleCustomer({
    subject: googleProfile.sub, email: parsedEmail.data, ...splitName(googleProfile),
  }, legalEdition(), db);
  if (accountError || !user) return redirectTo(`/ingresar?google=${accountError ?? "error"}`, request);

  if (user.role !== "CUSTOMER" || !user.active) return redirectTo("/ingresar?google=error", request);
  await endSession();
  if (!await startSession(user.id)) return redirectTo("/ingresar?google=error", request);
  if (user.memberSyncState !== "SYNCED") await syncMember(user.id);
  if (!user.profile?.lastName?.trim()) return redirectTo("/club/perfil?google=completar-apellido", request);
  return redirectTo("/club", request);
}
