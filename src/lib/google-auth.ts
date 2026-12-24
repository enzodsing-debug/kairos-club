import { cookies } from "next/headers";
import { newToken } from "@/lib/credentials";
import { googleStateCookie, readGoogleState, type GoogleAuthContext, type GoogleAuthMode } from "./google-auth-state";

export type { GoogleAuthMode } from "./google-auth-state";

const tls = process.env.NODE_ENV === "production" && process.env.KAIROS_LOCAL_PREVIEW !== "1";
const stateCookieName = tls ? "__Host-kairos-google-state" : "kairos-google-state";
const stateDuration = 10 * 60 * 1000;

type GoogleProfile = {
  sub: string;
  email: string;
  email_verified: boolean;
  given_name?: string;
  family_name?: string;
  name?: string;
};

function publicOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.kairosbarberia.com.ar").replace(/\/$/, "");
}

export function googleAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri() {
  return `${publicOrigin()}/api/auth/google/callback`;
}

export async function beginGoogleAuth(mode: GoogleAuthMode, userId?: string) {
  if (mode === "link" && !userId) throw new Error("La vinculación requiere una sesión de cliente.");
  const context: GoogleAuthContext = mode === "link" ? { mode, userId: userId! } : { mode };
  const state = newToken();
  const expiresAt = new Date(Date.now() + stateDuration);
  (await cookies()).set(stateCookieName, googleStateCookie(state, context), {
    httpOnly: true, sameSite: "lax", secure: tls, path: "/", expires: expiresAt
  });
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
    include_granted_scopes: "true"
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function consumeGoogleState(state: string): Promise<GoogleAuthContext | null> {
  const jar = await cookies();
  const raw = jar.get(stateCookieName)?.value;
  jar.delete(stateCookieName);
  return readGoogleState(raw, state);
}

export async function exchangeGoogleCode(code: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", cache: "no-store",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(), grant_type: "authorization_code"
    })
  });
  if (!response.ok) return null;
  const payload = await response.json() as { access_token?: string };
  return payload.access_token ?? null;
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile | null> {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    cache: "no-store", headers: { authorization: `Bearer ${accessToken}` }
  });
  if (!response.ok) return null;
  const profile = await response.json() as Partial<GoogleProfile>;
  if (typeof profile.sub !== "string" || typeof profile.email !== "string" || profile.email_verified !== true) return null;
  return profile as GoogleProfile;
}
