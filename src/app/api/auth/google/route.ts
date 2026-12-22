import { NextResponse } from "next/server";
import { beginGoogleAuth, googleAuthConfigured, type GoogleAuthMode } from "@/lib/google-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const mode: GoogleAuthMode = requestUrl.searchParams.get("mode") === "login" ? "login" : "signup";
  if (!googleAuthConfigured()) {
    const path = mode === "login" ? "/ingresar?google=no-configurado" : "/registro?google=no-configurado";
    return NextResponse.redirect(new URL(path, request.url));
  }
  return NextResponse.redirect(await beginGoogleAuth(mode));
}