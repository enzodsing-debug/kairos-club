"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { db } from "@/lib/db";
import { formFields, barberSchema, branchSchema, catalogSettingsSchema, categorySchema, offeringSchema, serviceSchema, type FormState } from "@/lib/forms";
import { requireAdmin } from "@/lib/session";

async function write<T>(
  form: FormData, schema: z.ZodType<T>, fields: string[], flags: string[], action: string,
  persist: (tx: Prisma.TransactionClient, input: T) => Promise<string>
): Promise<FormState> {
  const admin = await requireAdmin();
  const result = schema.safeParse(formFields(form, fields, flags));
  if (!result.success) {
    const issue = result.error.issues[0];
    const name = issue.path[0];
    const label = typeof name === "string" ? ({
      slug: "identificador", name: "nombre", displayOrder: "orden", priceMinor: "precio",
      promoPriceMinor: "precio promocional", promoStartsAt: "inicio de promoción", promoEndsAt: "fin de promoción",
      durationMinutes: "duración", galleryUrls: "galería", coverUrl: "portada", photoUrl: "foto",
      mapsUrl: "enlace de Maps", reviewUrl: "enlace de reseñas", priceLabel: "texto de precio",
      categoryId: "categoría", branchId: "sucursal", specialties: "especialidades", portfolioUrls: "trabajos"
    } as Record<string, string>)[name] : null;
    return { message: name ? `Revisá el campo de ${label ?? "datos"} y volvé a guardar.` : issue.message };
  }
  try {
    await db.$transaction(async (tx) => {
      const subjectId = await persist(tx, result.data);
      await tx.auditLog.create({ data: { actorId: admin.id, action, subjectId } });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { message: "Ese identificador ya está en uso." };
      if (["P2003", "P2025"].includes(error.code)) return { message: "Un registro relacionado ya no está disponible." };
    }
    throw error;
  }
  for (const path of ["/", "/club", "/admin", "/barberos", "/club/perfil", "/servicios", "/sucursales", "/registro"]) revalidatePath(path);
  revalidatePath("/servicios/[slug]", "page");
  return { message: "Cambios guardados.", ok: true };
}

const base = ["id", "slug", "name", "displayOrder"];

export async function saveBranch(_: FormState, form: FormData) {
  return write(form, branchSchema, [...base, "description", "address", "openingHours", "phone", "mapsUrl", "reviewUrl", "photoUrl"], ["active"],
    "catalog.branch_saved", async (tx, { id, ...data }) => (id
      ? await tx.branch.update({ where: { id }, data }) : await tx.branch.create({ data })).id);
}

export async function saveCategory(_: FormState, form: FormData) {
  return write(form, categorySchema, base, [], "catalog.category_saved", async (tx, { id, ...data }) => (id
    ? await tx.category.update({ where: { id }, data }) : await tx.category.create({ data })).id);
}

export async function saveBarber(_: FormState, form: FormData) {
  return write(form, barberSchema, [...base, "branchId", "bio", "photoUrl", "specialties", "portfolioUrls"], ["active"],
    "catalog.barber_saved", async (tx, { id, ...data }) => (id
      ? await tx.barber.update({ where: { id }, data }) : await tx.barber.create({ data })).id);
}

export async function saveService(_: FormState, form: FormData) {
  return write(form, serviceSchema, [...base, "categoryId", "description", "coverUrl", "galleryUrls", "variant"], ["active", "bookingAvailable"],
    "catalog.service_saved", async (tx, { id, ...data }) => (id
      ? await tx.service.update({ where: { id }, data }) : await tx.service.create({ data })).id);
}

export async function saveOffering(_: FormState, form: FormData) {
  return write(form, offeringSchema, ["serviceId", "branchId", "durationMinutes", "priceMinor", "promoPriceMinor", "promoStartsAt", "promoEndsAt", "promoTerms"],
    ["active", "bookingEnabled"], "catalog.branch_service_saved", async (tx, { serviceId, branchId, ...data }) => {
      await tx.branchService.upsert({
        where: { serviceId_branchId: { serviceId, branchId } }, create: { serviceId, branchId, ...data }, update: data
      });
      return `${serviceId}:${branchId}`;
    });
}

export async function saveSettings(_: FormState, form: FormData) {
  return write(form, catalogSettingsSchema, ["priceLabel"], [], "catalog.settings_saved", async (tx, data) => {
    return (await tx.catalogSettings.upsert({ where: { id: "main" }, create: { id: "main", ...data }, update: data })).id;
  });
}
