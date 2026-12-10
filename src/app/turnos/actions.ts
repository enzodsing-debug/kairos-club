"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, dateAtUtc } from "@/lib/booking";
import { requireCustomer } from "@/lib/session";
import { syncBooking } from "@/lib/control-sync";
import { campaignAvailability, chooseAutomaticBarber, findReservationCampaign } from "@/lib/smart-booking";

export async function reserve(form: FormData) {
  if (!bookingEnabled) redirect("/turnos?estado=proximamente");
  const user = await requireCustomer();
  const branchSlug = String(form.get("branchSlug") ?? "los-troncos");
  const requestedBarberId = String(form.get("barberId") ?? "");
  const date = String(form.get("date") ?? "");
  const minutes = Number(form.get("minutes"));
  const parsed = dateAtUtc(date);
  if (!parsed || !bookingDates().includes(date) || !Number.isInteger(minutes)) redirect("/turnos?error=fecha");

  const campaign = await findReservationCampaign(date, true);
  let barberId = requestedBarberId;
  let durationMinutes = 30;
  let serviceId: string | undefined;
  let priceBaseMinor: number | undefined;
  let reservationFeeMinor: number | undefined;
  let depositMinor: number | undefined;
  let totalPriceMinor: number | undefined;
  let balanceMinor: number | undefined;
  let assignmentMode = "EXPLICIT";

  if (campaign) {
    const available = await campaignAvailability(campaign.id, date, requestedBarberId || undefined);
    const selected = requestedBarberId
      ? available.find((slot) => slot.barberId === requestedBarberId && slot.startMinutes === minutes)
      : await chooseAutomaticBarber({
        campaignId: campaign.id,
        date,
        startMinutes: minutes,
        durationMinutes: campaign.rules[0]?.durationMinutes ?? 30,
        branchId: undefined
      });
    if (!selected) redirect("/turnos?error=ocupado");
    barberId = selected.barberId;
    durationMinutes = "durationMinutes" in selected ? selected.durationMinutes : campaign.rules.find((rule) => rule.barberId === barberId)?.durationMinutes ?? 30;
    serviceId = campaign.serviceId ?? undefined;
    priceBaseMinor = campaign.basePriceMinor ?? undefined;
    reservationFeeMinor = campaign.reservationFeeMinor ?? undefined;
    depositMinor = campaign.depositMinor ?? undefined;
    totalPriceMinor = (priceBaseMinor ?? 0) + (reservationFeeMinor ?? 0);
    balanceMinor = totalPriceMinor - (depositMinor ?? 0);
    assignmentMode = requestedBarberId ? "EXPLICIT" : "AUTO";
  }

  const path = `/turnos/los-troncos/${encodeURIComponent(barberId)}?branch=${encodeURIComponent(branchSlug)}&fecha=${encodeURIComponent(date)}`;
  const barber = await db.barber.findFirst({ where: { id: barberId, active: true, branch: { slug: branchSlug, active: true } } });
  if (!barber) redirect("/turnos?error=barbero");
  if (!campaign) {
    const occupied = await db.booking.findMany({ where: { barberId, localDate: parsed, status: "CONFIRMED" }, select: { startMinutes: true } });
    if (!availableSlots(date, occupied.map((item) => item.startMinutes)).includes(minutes)) redirect(`${path}&error=ocupado`);
  }
  let bookingId = "";
  try {
    await db.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          userId: user.id, branchId: barber.branchId, barberId, localDate: parsed, startMinutes: minutes,
          durationMinutes, assignmentMode, serviceId, campaignId: campaign?.id,
          priceBaseMinor, reservationFeeMinor, depositMinor, totalPriceMinor, balanceMinor,
          paymentStatus: campaign ? "PENDING" : "NOT_REQUIRED"
        }
      });
      if (assignmentMode === "AUTO" && campaign) {
        await tx.bookingProfessionalRule.updateMany({
          where: { campaignId: campaign.id, barberId },
          data: { lastAutoAssignedAt: new Date() }
        });
      }
      bookingId = booking.id;
      await tx.auditLog.create({ data: { actorId: user.id, action: "booking.confirmed", subjectId: booking.id } });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") redirect(`${path}&error=ocupado`);
    throw error;
  }
  await syncBooking(bookingId);
  revalidatePath("/club");
  redirect("/club?reserva=confirmada");
}

export async function cancelBooking(form: FormData) {
  const user = await requireCustomer();
  const id = String(form.get("id") ?? "");
  const cancelled = await db.$transaction(async (tx) => {
    const changed = await tx.booking.updateMany({ where: { id, userId: user.id, status: "CONFIRMED", localDate: { gte: dateAtUtc(bookingDates()[0])! } }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    if (changed.count) await tx.auditLog.create({ data: { actorId: user.id, action: "booking.cancelled", subjectId: id } });
    return changed.count > 0;
  });
  if (cancelled) {
    await db.booking.update({ where: { id }, data: { syncState: "PENDING", syncedAt: null } });
    await syncBooking(id);
  }
  revalidatePath("/club");
  redirect("/club");
}
