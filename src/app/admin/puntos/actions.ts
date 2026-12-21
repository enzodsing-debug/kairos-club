"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { findPointRuleForService, getPointsConfiguration, syncServiceHistoryPoints } from "@/lib/points";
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
  return { message: action === "points.manual_adjustment_saved" ? "Corrección de puntos guardada y auditada." : "Cambios guardados.", ok: true } satisfies FormState;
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

export async function adjustPoints(_: FormState, form: FormData) {
  const admin = await requireAdmin();
  const email = text(form.get("email")).toLowerCase();
  const serviceName = text(form.get("serviceName"));
  const performedAtValue = text(form.get("performedAt"));
  const points = whole(text(form.get("points")), 1, 999999);
  const note = text(form.get("note"));
  if (!email || !serviceName || !performedAtValue || points === null || !note) {
    return fail("Completá email, servicio, fecha, puntos y motivo.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(performedAtValue)) return fail("La fecha debe tener formato AAAA-MM-DD.");
  const performedAt = new Date(`${performedAtValue}T00:00:00.000Z`);
  if (Number.isNaN(performedAt.getTime())) return fail("La fecha no es válida.");
  const user = await db.user.findUnique({ where: { email }, select: { id: true, email: true } });
  if (!user) return fail("No encontramos un socio con ese email.");
  const config = await getPointsConfiguration();
  const rule = findPointRuleForService(serviceName, config.rules, "SERVICE");
  const expiresAt = new Date(performedAt);
  expiresAt.setUTCMonth(expiresAt.getUTCMonth() + config.settings.validityMonths);
  const row = await db.pointsLedger.create({
    data: {
      userId: user.id,
      serviceRuleId: rule && !rule.id.startsWith("default-") ? rule.id : null,
      kind: "MANUAL_ADJUSTMENT",
      pointsDelta: points,
      amountMinor: rule?.priceMinor ?? null,
      note: `Corrección histórica · ${serviceName} · servicio realizado el ${performedAtValue} · ${note}`,
      expiresAt
    }
  });
  return finish("points.manual_adjustment_saved", row.id, admin.id);
}

export async function reconcileAllPoints(_: FormState, __: FormData) {
  const admin = await requireAdmin();
  const users = await db.user.findMany({ where: { role: "CUSTOMER" }, select: { id: true } });
  let removedLedgerRows = 0;
  for (let index = 0; index < users.length; index += 8) {
    const batch = await Promise.all(users.slice(index, index + 8).map(async (user) => {
      const before = await db.pointsLedger.findMany({ where: { userId: user.id }, select: { id: true } });
      await syncServiceHistoryPoints(user.id);
      const after = new Set((await db.pointsLedger.findMany({ where: { userId: user.id }, select: { id: true } })).map((row) => row.id));
      return before.filter((row) => !after.has(row.id)).length;
    }));
    removedLedgerRows += batch.reduce((total, count) => total + count, 0);
  }
  await db.auditLog.create({ data: { actorId: admin.id, action: "points.reconciled_against_control", subjectId: "all-customers" } });
  for (const path of ["/admin/puntos", "/ranking", "/club", "/club/puntos"]) revalidatePath(path);
  return { ok: true, message: `Reconciliación finalizada: ${users.length} cuentas recalculadas con ventas verificadas; ${removedLedgerRows} movimientos sin respaldo retirados. No se borraron historiales.` } satisfies FormState;
}
