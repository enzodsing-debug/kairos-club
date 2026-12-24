import { NextResponse } from "next/server";
import { beginGoogleAuth, googleAuthConfigured, type GoogleAuthMode } from "@/lib/google-auth";
import { requireCustomer } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const requestedMode = requestUrl.searchParams.get("mode");
  const mode: GoogleAuthMode = requestedMode === "link" ? "link" : requestedMode === "login" ? "login" : "signup";
  const user = mode === "link" ? await requireCustomer() : null;
  if (!googleAuthConfigured()) {
    const path = mode === "link" ? "/club/perfil?google=no-configurado" : mode === "login" ? "/ingresar?google=no-configurado" : "/registro?google=no-configurado";
    return NextResponse.redirect(new URL(path, request.url));
  }
  return NextResponse.redirect(await beginGoogleAuth(mode, user?.id));
}
