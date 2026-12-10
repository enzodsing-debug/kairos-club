"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { syncBooking, syncMember } from "@/lib/control-sync";
import { mercadoPagoConfigured } from "@/lib/mercado-pago";
import { requireAdmin } from "@/lib/session";
import { campaignSlug, reservationBranchDefaults, reservationDefaults, validateCampaignConfig, matchesBarberAlias } from "@/lib/reservation-campaign";
import type { FormState } from "@/lib/forms";

function amountInMinor(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const amount = Number(raw.replace(",", "."));
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : null;
}

function integer(value: FormDataEntryValue | null, fallback: number) {
  const parsed = Number(String(value ?? ""));
  return Number.isInteger(parsed) ? parsed : fallback;
}

export async function saveReservationCampaign(_previous: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const date = String(data.get("date") ?? "");
  const basePriceMinor = amountInMinor(data.get("basePrice"));
  const reservationFeeMinor = amountInMinor(data.get("reservationFee"));
  const depositMinor = amountInMinor(data.get("deposit"));
  const startMinutes = integer(data.get("startMinutes"), reservationDefaults.startMinutes);
  const endMinutes = integer(data.get("endMinutes"), reservationDefaults.endMinutes);
  const retentionMinutes = integer(data.get("retentionMinutes"), reservationDefaults.retentionMinutes);
  const publicEnabled = data.get("publicEnabled") === "on";
  const errors = validateCampaignConfig({
    startsOn: date,
    endsOn: date,
    startMinutes,
    endMinutes,
    basePriceMinor,
    reservationFeeMinor,
    depositMinor,
    retentionMinutes,
    publicEnabled
  });
  if (errors.length) return { message: errors.join(" ") };
  if (publicEnabled && !mercadoPagoConfigured()) return { message: "No se puede publicar la agenda hasta configurar Mercado Pago, el webhook y APP_URL." };

  const service = await db.service.findUnique({ where: { slug: reservationDefaults.serviceSlug }, select: { id: true } });
  if (!service) return { message: "No se encontró el servicio Corte en el catálogo." };

  const branches = await db.branch.findMany({
    where: { slug: { in: reservationBranchDefaults.map((branch) => branch.branchSlug) }, active: true },
    include: { barbers: { where: { active: true } } }
  });
  const missing: string[] = [];
  const resolvedRules = reservationBranchDefaults.flatMap((branchDefault) => {
    const branch = branches.find((item) => item.slug === branchDefault.branchSlug);
    if (!branch) {
      missing.push(branchDefault.branchName);
      return [];
    }
    return branchDefault.rules.map((rule) => {
      const barber = branch.barbers.find((item) => matchesBarberAlias(item.name, rule.aliases));
      if (!barber) missing.push(`${branchDefault.branchName}: ${rule.barberName}`);
      return barber ? { barberId: barber.id, durationMinutes: rule.durationMinutes, reservableSlots: rule.reservableSlots, walkInSlots: rule.walkInSlots, priority: rule.priority } : null;
    }).filter((rule): rule is NonNullable<typeof rule> => Boolean(rule));
  });
  if (missing.length) return { message: `Faltan barberos configurados: ${missing.join(", ")}.` };

  const campaign = await db.bookingCampaign.upsert({
    where: { slug: campaignSlug(date) },
    create: {
      slug: campaignSlug(date), name: `Campaña Corte ${date}`, startsOn: new Date(`${date}T00:00:00.000Z`),
      endsOn: new Date(`${date}T00:00:00.000Z`), timezone: "America/Argentina/Buenos_Aires",
      startMinutes, endMinutes, basePriceMinor, reservationFeeMinor, depositMinor, retentionMinutes,
      publicEnabled, serviceId: service.id
    },
    update: {
      name: `Campaña Corte ${date}`, startMinutes, endMinutes, basePriceMinor, reservationFeeMinor,
      depositMinor, retentionMinutes, publicEnabled, serviceId: service.id
    },
    select: { id: true }
  });
  await db.$transaction(async (tx) => {
    await tx.bookingProfessionalRule.deleteMany({ where: { campaignId: campaign.id } });
    await tx.bookingProfessionalRule.createMany({
      data: resolvedRules.map((rule) => ({ campaignId: campaign.id, ...rule }))
    });
  });
  revalidatePath("/admin/turnos");
  return { ok: true, message: `Campaña ${date} guardada. ${publicEnabled ? "Agenda pública habilitada." : "Agenda pública pausada."}` };
}

export async function retryBookings() {
  await requireAdmin();
  const pending = await db.booking.findMany({ where: { syncState: "PENDING" }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 50 });
  for (const booking of pending) await syncBooking(booking.id);
  const members = await db.user.findMany({ where: { role: "CUSTOMER", memberSyncState: "PENDING" }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 50 });
  for (const member of members) await syncMember(member.id);
  revalidatePath("/admin/turnos");
}
