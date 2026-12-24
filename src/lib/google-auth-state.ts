import { timingSafeEqual } from "node:crypto";

export type GoogleAuthMode = "signup" | "login" | "link";
export type GoogleAuthContext = { mode: "signup" | "login" } | { mode: "link"; userId: string };

export function googleStateCookie(state: string, context: GoogleAuthContext) {
  return context.mode === "link" ? `${state}.link.${context.userId}` : `${state}.${context.mode}`;
}

export function readGoogleState(raw: string | undefined, state: string): GoogleAuthContext | null {
  if (!raw || !state) return null;
  const [saved, mode, userId, extra] = raw.split(".");
  const left = Buffer.from(saved ?? "");
  const right = Buffer.from(state);
  if (left.length !== right.length || !timingSafeEqual(left, right) || extra !== undefined) return null;
  if ((mode === "signup" || mode === "login") && userId === undefined) return { mode };
  if (mode === "link" && userId && /^[a-zA-Z0-9_-]{1,100}$/.test(userId)) return { mode, userId };
  return null;
}

export function googleLinkSessionMatches(context: GoogleAuthContext, user: { id: string; active: boolean; role: string } | null) {
  return context.mode === "link" && !!user && user.id === context.userId && user.active && user.role === "CUSTOMER";
}
