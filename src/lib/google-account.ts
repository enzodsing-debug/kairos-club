import type { Prisma, PrismaClient } from "../generated/prisma/client";

export type GoogleAccountDatabase = Pick<PrismaClient, "user">;
export type GoogleIdentity = {
  subject: string;
  email: string;
  firstName: string;
  lastName: string;
};

type AccountError = "admin" | "inactiva" | "cuenta-vinculada" | "registro-no-disponible" | "cuenta-existente";
type GoogleCustomer = Prisma.UserGetPayload<{ include: { profile: true } }>;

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
    } else if (!user.googleSubject || !user.emailVerifiedAt || !user.profile) {
      // El filtro evita sobrescribir una vinculación realizada por otro intento concurrente.
      user = await database.user.update({
        where: { id: user.id, active: true, role: "CUSTOMER", OR: [{ googleSubject: null }, { googleSubject: identity.subject }] },
        data: {
          googleSubject: identity.subject, emailVerifiedAt: user.emailVerifiedAt ?? now,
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
