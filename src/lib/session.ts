import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { digest, newToken } from "./credentials";

const tls = process.env.NODE_ENV === "production" && process.env.KAIROS_LOCAL_PREVIEW !== "1";
const name = tls ? "__Host-kairos-session" : "kairos-session";
const duration = 7 * 24 * 60 * 60 * 1000;

export async function currentUser() {
  const token = (await cookies()).get(name)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: digest(token) },
    select: { expiresAt: true, user: { select: {
      id: true, createdAt: true, email: true, googleSubject: true, active: true, role: true, emailVerifiedAt: true, demo: true, memberSyncState: true,
      profile: { include: { preferredBranch: true, favoriteBarber: true } }
    } } }
  });
  return session && session.expiresAt > new Date() && session.user.active ? session.user : null;
}

export async function startSession(userId: string, passwordHash?: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + duration);
  const created = await db.$transaction(async (tx) => {
    const users = passwordHash
      ? await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "User" WHERE "id" = ${userId} AND "passwordHash" = ${passwordHash} AND "active" FOR UPDATE`
      : await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "User" WHERE "id" = ${userId} AND "active" FOR UPDATE`;
    if (users.length === 0) return false;
    await tx.session.create({ data: { tokenHash: digest(token), userId, expiresAt } });
    return true;
  });
  if (!created) return false;
  (await cookies()).set(name, token, { httpOnly: true, path: "/", sameSite: "lax", secure: tls, expires: expiresAt });
  return true;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(name)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: digest(token) } });
  jar.delete(name);
}

export async function requireCustomer() {
  const user = await currentUser();
  if (!user || user.role !== "CUSTOMER" || !user.profile) redirect("/ingresar");
  return { ...user, profile: user.profile };
}

export async function requireAdmin() {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") redirect("/admin/ingresar");
  return user;
}
