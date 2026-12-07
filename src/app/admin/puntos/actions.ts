"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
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

export async function savePointBonus(_: FormState, form: FormData) {
  const admin = await requireAdmin();
  const idValue = text(form.get("id"));
  const action = text(form.get("action"));
  const points = whole(text(form.get("points")), 0, 999999);
  const displayOrder = whole(text(form.get("displayOrder")), 0, 99999);
  if (!action || points === null || displayOrder === null) return fail("Completá acción, puntos y orden.");
  const data = { action, points, displayOrder, active: bool(form, "active") };
  const row = idValue ? await db.pointsBonus.update({ where: { id: idValue }, data }) : await db.pointsBonus.create({ data });
  return finish("points.bonus_saved", row.id, admin.id);
}

export async function savePointCampaign(_: FormState, form: FormData) {
  const admin = await requireAdmin();
  const extraPoints = whole(text(form.get("extraPoints")), 0, 999999);
  const weekdayValue = text(form.get("weekday"));
  const weekday = weekdayValue ? whole(weekdayValue, 0, 6) : null;
  if (!text(form.get("name")) || extraPoints === null || (weekdayValue && weekday === null)) return fail("Completá nombre, puntos y día válido.");
  const data = {
    name: text(form.get("name")), description: text(form.get("description")) || null, extraPoints,
    branchId: text(form.get("branchId")) || null, barberId: text(form.get("barberId")) || null, serviceId: text(form.get("serviceId")) || null,
    weekday, active: bool(form, "active")
  };
  const campaignId = text(form.get("id"));
  const row = campaignId ? await db.pointsCampaign.update({ where: { id: campaignId }, data }) : await db.pointsCampaign.create({ data });
  return finish("points.campaign_saved", row.id, admin.id);
}

export async function adjustPoints(_: FormState, form: FormData) {
  const admin = await requireAdmin();
  const email = text(form.get("email")).toLowerCase();
  const pointsDelta = whole(text(form.get("pointsDelta")), -999999, 999999);
  const note = text(form.get("note"));
  if (!email || pointsDelta === null || pointsDelta === 0 || !note) return fail("Indicá email, un ajuste distinto de cero y el motivo.");
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return fail("No encontramos un cliente con ese email.");
  const row = await db.pointsLedger.create({ data: { userId: user.id, kind: "ADJUSTMENT", pointsDelta, note } });
  return finish("points.manual_adjustment", row.id, admin.id);
}
