"use server";

import { Prisma } from "@/generated/prisma/client";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/credentials";
import { emailSchema, passwordSchema, type FormState } from "@/lib/forms";
import { allowAttempt } from "@/lib/limits";

export async function registerFirstAdmin(_: FormState, form: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  const password = passwordSchema.safeParse(form.get("password"));
  const confirmation = String(form.get("passwordConfirmation") ?? "");

  if (!email.success || !password.success || password.data !== confirmation) {
    return { message: "Revisá el email y las contraseñas. Deben coincidir y tener al menos 12 caracteres." };
  }
  if (!await allowAttempt("admin-bootstrap", email.data, 3)) {
    return { message: "Hubo demasiados intentos. Probá de nuevo más tarde." };
  }

  try {
    await db.$transaction(async (tx) => {
      const existingAdmin = await tx.user.findFirst({
        where: { role: "ADMIN", active: true },
        select: { id: true }
      });
      if (existingAdmin) throw new Error("ADMIN_ALREADY_EXISTS");

      const user = await tx.user.create({
        data: {
          email: email.data,
          role: "ADMIN",
          passwordHash: await hashPassword(password.data)
        },
        select: { id: true }
      });
      await tx.auditLog.create({
        data: { actorId: user.id, subjectId: user.id, action: "admin.first_account_created" }
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "ADMIN_ALREADY_EXISTS") {
      return { message: "Ya existe una cuenta administrativa. Ingresá con ella o pedí un restablecimiento seguro." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { message: "Ese email ya está registrado." };
    }
    throw error;
  }

  redirect("/admin/ingresar?creado=1");
}
