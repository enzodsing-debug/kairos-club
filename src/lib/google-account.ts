import type { Prisma, PrismaClient } from "../generated/prisma/client";

export type GoogleAccountDatabase = Pick<PrismaClient, "user">;
export type GoogleIdentity = {
  subject: string;
  email: string;
  firstName: string;
  lastName: string;
};

type AccountError = "admin" | "inactiva" | "cuenta-vinculada" | "registro-no-disponible" | "cuenta-existente" | "google-otra-cuenta";
type GoogleCustomer = Prisma.UserGetPayload<{ include: { profile: true } }>;

export async function linkGoogleCustomer(userId: string, identity: GoogleIdentity, database: GoogleAccountDatabase): Promise<AccountError | null> {
  const user = await database.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) return "inactiva";
  if (user.role !== "CUSTOMER") return "admin";
  if (user.googleSubject && user.googleSubject !== identity.subject) return "cuenta-vinculada";
  const linked = await database.user.findUnique({ where: { googleSubject: identity.subject }, select: { id: true } });
  if (linked && linked.id !== user.id) return "google-otra-cuenta";
  if (user.googleSubject === identity.subject) return null;
  try {
    const changed = await database.user.updateMany({
      where: { id: user.id, active: true, role: "CUSTOMER", OR: [{ googleSubject: null }, { googleSubject: identity.subject }] },
      data: {
        googleSubject: identity.subject,
        ...(identity.email === user.email && !user.emailVerifiedAt ? { emailVerifiedAt: new Date() } : {}),
      },
    });
    return changed.count === 1 ? null : "cuenta-vinculada";
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return "google-otra-cuenta";
    throw error;
  }
}

export async function resolveGoogleCustomer(
  identity: GoogleIdentity,
  legal: { version: string } | null,
  database: GoogleAccountDatabase,
  retry = true,
): Promise<{ user: GoogleCustomer | null; error: AccountError | null }> {
  const failure = (error: AccountError) => ({ user: null, error });
  let user = await database.user.findUnique({ where: { googleSubject: identity.subject }, include: { profile: true } });
  if (!user) user = await database.user.findUnique({ where: { email: identity.email }, include: { profile: true } });

  if (user) {
    if (user.role !== "CUSTOMER") return failure("admin");
    if (!user.active) return failure("inactiva");
    if (user.googleSubject && user.googleSubject !== identity.subject) return failure("cuenta-vinculada");
  }
  if ((!user || !user.profile) && !legal) return failure("registro-no-disponible");

  const now = new Date();
  const verifiesPrimaryEmail = !user || identity.email === user.email;
  const profile = {
    firstName: identity.firstName, lastName: identity.lastName, phone: null, birthDate: null,
    legalVersion: legal?.version ?? "", legalAcceptedAt: now,
  };

  try {
    if (!user) {
      user = await database.user.create({
        data: {
          email: identity.email, passwordHash: null, googleSubject: identity.subject, emailVerifiedAt: now,
          profile: { create: profile },
        },
        include: { profile: true },
      });
    } else if (!user.googleSubject || (!user.emailVerifiedAt && verifiesPrimaryEmail) || !user.profile) {
      // El filtro evita sobrescribir una vinculación realizada por otro intento concurrente.
      user = await database.user.update({
        where: { id: user.id, active: true, role: "CUSTOMER", OR: [{ googleSubject: null }, { googleSubject: identity.subject }] },
        data: {
          googleSubject: identity.subject, emailVerifiedAt: user.emailVerifiedAt ?? (verifiesPrimaryEmail ? now : null),
          ...(!user.profile ? { profile: { create: profile } } : {}),
        },
        include: { profile: true },
      });
    }
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error.code === "P2002" || error.code === "P2025")) {
      if (retry) return resolveGoogleCustomer(identity, legal, database, false);
      return failure("cuenta-existente");
    }
    throw error;
  }
  return { user, error: null };
}
