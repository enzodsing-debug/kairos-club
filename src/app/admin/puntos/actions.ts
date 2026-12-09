"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { reconcileMemberServices } from "@/lib/control-sync";
import { requireAdmin } from "@/lib/session";
import type { FormState } from "@/lib/forms";

const id = z.string().trim().max(50);
const text = (value: FormDataEntryValue | null) => String(value ?? "").trim();
const bool = (form: FormData, name: string) => form.get(name) === "on";
const whole = (value: string, minimum = 0, maximum = 999999) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= minimum && parsed <= maximum ? parsed : null;
};
const money = (value: string) => {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 99999999 ? Math.round(parsed * 100) : null;
};

async function finish(action: string, subjectId: string, actorId: string) {
  await db.auditLog.create({ data: { actorId, action, subjectId } });
  for (const path of ["/admin", "/admin/puntos", "/club", "/club/puntos"]) revalidatePath(path);
  return { message: "Cambios guardados.", ok: true } satisfies FormState;
}

async function fail(message: string) { return { message } satisfies FormState; }

export async function savePointsSettings(_: FormState, form: FormData) {
  const admin = await requireAdmin();
  const pointsPerThousand = whole(text(form.get("pointsPerThousand")), 1, 100);
  const validityMonths = whole(text(form.get("validityMonths")), 1, 120);
  if (pointsPerThousand === null || validityMonths === null) return fail("Revisá la cantidad de puntos y la vigencia.");
  const row = await db.pointsSettings.upsert({ where: { id: "main" }, update: { pointsPerThousand, validityMonths }, create: { id: "main", pointsPerThousand, validityMonths } });
  return finish("points.settings_saved", row.id, admin.id);
}

export async function savePointServiceRule(_: FormState, form: FormData) {
  const admin = await requireAdmin();
  const idValue = text(form.get("id"));
  const slug = text(form.get("slug"));
  const name = text(form.get("name"));
  const category = text(form.get("category"));
  const priceMinor = money(text(form.get("price")));
  const points = whole(text(form.get("points")), 0, 999999);
  const displayOrder = whole(text(form.get("displayOrder")), 0, 99999);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !name || !category || priceMinor === null || points === null || displayOrder === null) return fail("Completá nombre, identificador, grupo, precio, puntos y orden.");
  try {
    const data = { slug, name, category, priceMinor, points, displayOrder, active: bool(form, "active") };
    const row = idValue ? await db.pointsServiceRule.update({ where: { id: idValue }, data }) : await db.pointsServiceRule.create({ data });
    return finish("points.service_rule_saved", row.id, admin.id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("Ese identificador ya está en uso.");
    throw error;
  }
}

export async function savePointReward(_: FormState, form: FormData) {
  const admin = await requireAdmin();
  const idValue = text(form.get("id"));
  const name = text(form.get("name"));
  const description = text(form.get("description")) || null;
  const pointsCost = whole(text(form.get("pointsCost")), 1, 999999);
  const displayOrder = whole(text(form.get("displayOrder")), 0, 99999);
  if (!name || pointsCost === null || displayOrder === null) return fail("Completá nombre, puntos necesarios y orden.");
  const data = { name, description, pointsCost, displayOrder, active: bool(form, "active") };
  const row = idValue ? await db.pointsReward.update({ where: { id: idValue }, data }) : await db.pointsReward.create({ data });
  return finish("points.reward_saved", row.id, admin.id);
}

export async function savePointBonus(_: FormState, __: FormData) {
  return fail("Las bonificaciones están desactivadas: los puntos solo provienen de servicios o productos confirmados en Kairos Caja.");
}

export async function savePointCampaign(_: FormState, __: FormData) {
  return fail("Las campañas están desactivadas: los puntos solo provienen de servicios o productos confirmados en Kairos Caja.");
}

export async function adjustPoints(_: FormState, __: FormData) {
  return fail("Los puntos solo se generan por servicios o productos confirmados en Kairos Caja.");
}

export async function reconcileAllPoints(_: FormState, __: FormData) {
  const admin = await requireAdmin();
  const users = await db.user.findMany({ where: { role: "CUSTOMER" }, select: { id: true } });
  let checked = 0;
  let skipped = 0;
  let deletedHistory = 0;
  let removedLedgerRows = 0;
  for (let index = 0; index < users.length; index += 8) {
    const batch = await Promise.all(users.slice(index, index + 8).map((user) => reconcileMemberServices(user.id)));
    for (const result of batch) {
      if (!result.ok) skipped += 1;
      else {
        checked += 1;
        deletedHistory += result.deletedHistory;
        removedLedgerRows += result.removedPoints;
      }
    }
  }
  if (checked === 0 && skipped > 0) return fail("No se pudo verificar Caja. No se modificaron los historiales ni los puntos; reintentá cuando la conexión esté disponible.");
  await db.auditLog.create({ data: { actorId: admin.id, action: "points.reconciled_against_control", subjectId: "all-customers" } });
  for (const path of ["/admin/puntos", "/ranking", "/club", "/club/puntos"]) revalidatePath(path);
  return { ok: true, message: `${skipped ? "Reconciliación parcial" : "Reconciliación finalizada"}: ${checked} cuentas verificadas, ${deletedHistory} registros históricos retirados y ${removedLedgerRows} movimientos de puntos eliminados${skipped ? `; ${skipped} cuentas no pudieron verificarse` : ""}.` } satisfies FormState;
}
