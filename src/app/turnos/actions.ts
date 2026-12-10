"use server";

import { Prisma } from "@/generated/prisma/client";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, dateAtUtc } from "@/lib/booking";
import { requireCustomer } from "@/lib/session";
import { syncBooking } from "@/lib/control-sync";
import { campaignAvailability, chooseAutomaticBarber, findReservationCampaign } from "@/lib/smart-booking";
import { createMercadoPagoOrder, mercadoPagoConfigured } from "@/lib/mercado-pago";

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
  let branchId: string | undefined;

  if (campaign) {
    if (!mercadoPagoConfigured()) redirect("/turnos?error=pago-no-configurado");
    const selectedBranch = await db.branch.findUnique({ where: { slug: branchSlug, active: true }, select: { id: true } });
    if (!selectedBranch) redirect("/turnos?error=sucursal");
    branchId = selectedBranch.id;
    const available = await campaignAvailability(campaign.id, date, requestedBarberId || undefined);
    const selected = requestedBarberId
      ? available.find((slot) => slot.barberId === requestedBarberId && slot.startMinutes === minutes)
      : await chooseAutomaticBarber({
        campaignId: campaign.id,
        date,
        startMinutes: minutes,
        durationMinutes: campaign.rules[0]?.durationMinutes ?? 30,
        branchId
      });
    if (!selected) redirect("/turnos?error=ocupado");
    barberId = selected.barberId;
    durationMinutes = "durationMinutes" in selected
      ? selected.durationMinutes
      : campaign.rules.find((rule) => rule.barberId === barberId)?.durationMinutes ?? 30;
    serviceId = campaign.serviceId ?? undefined;
    priceBaseMinor = campaign.basePriceMinor ?? undefined;
    reservationFeeMinor = campaign.reservationFeeMinor ?? 500000;
    totalPriceMinor = (priceBaseMinor ?? 0) + reservationFeeMinor;
    depositMinor = campaign.depositMinor ?? Math.ceil(totalPriceMinor / 2);
    balanceMinor = totalPriceMinor - depositMinor;
    assignmentMode = requestedBarberId ? "EXPLICIT" : "AUTO";
  }

  const path = `/turnos/los-troncos/${encodeURIComponent(barberId)}?branch=${encodeURIComponent(branchSlug)}&fecha=${encodeURIComponent(date)}`;
  const barber = await db.barber.findFirst({ where: { id: barberId, active: true, branch: { slug: branchSlug, active: true } }, include: { branch: true } });
  if (!barber) redirect("/turnos?error=barbero");
  if (!campaign) {
    const occupied = await db.booking.findMany({ where: { barberId, localDate: parsed, status: "CONFIRMED" }, select: { startMinutes: true } });
    if (!availableSlots(date, occupied.map((item) => item.startMinutes)).includes(minutes)) redirect(`${path}&error=ocupado`);
  }

  let bookingId = "";
  try {
    const booking = await db.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          userId: user.id,
          branchId: barber.branchId,
          barberId,
          localDate: parsed,
          startMinutes: minutes,
          durationMinutes,
          assignmentMode,
          serviceId,
          campaignId: campaign?.id,
          priceBaseMinor,
          reservationFeeMinor,
          depositMinor,
          totalPriceMinor,
          balanceMinor,
          status: campaign ? "HOLD" : "CONFIRMED",
          holdUntil: campaign ? new Date(Date.now() + (campaign.retentionMinutes ?? 10) * 60_000) : null,
          paymentStatus: campaign ? "PENDING" : "NOT_REQUIRED"
        }
      });
      if (assignmentMode === "AUTO" && campaign) {
        await tx.bookingProfessionalRule.updateMany({
          where: { campaignId: campaign.id, barberId },
          data: { lastAutoAssignedAt: new Date() }
        });
      }
      await tx.auditLog.create({ data: { actorId: user.id, action: campaign ? "booking.hold-created" : "booking.confirmed", subjectId: created.id } });
      return created;
    });
    bookingId = booking.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") redirect(`${path}&error=ocupado`);
    throw error;
  }

  if (!campaign) {
    await syncBooking(bookingId);
    revalidatePath("/club");
    redirect("/club?reserva=confirmada");
  }

  const idempotencyKey = randomUUID();
  let order: Awaited<ReturnType<typeof createMercadoPagoOrder>>;
  try {
    order = await createMercadoPagoOrder({
      bookingId,
      amountMinor: depositMinor!,
      title: `Seña de turno · ${barber.branch.name}`,
      payer: {
        email: user.email,
        firstName: user.profile?.firstName ?? "Cliente",
        lastName: user.profile?.lastName ?? "Kairos"
      },
      idempotencyKey
    });
  } catch {
    await db.booking.update({ where: { id: bookingId }, data: { status: "CANCELLED", cancelledAt: new Date(), paymentStatus: "FAILED" } });
    redirect("/turnos?error=pago");
  }

  try {
    await db.$transaction(async (tx) => {
      await tx.bookingPayment.create({
        data: {
          bookingId,
          idempotencyKey,
          providerOrderId: order.orderId,
          amountMinor: depositMinor!,
          checkoutUrl: order.checkoutUrl,
          status: "PENDING"
        }
      });
      await tx.booking.update({ where: { id: bookingId }, data: { paymentReference: order.orderId } });
    });
  } catch {
    await db.booking.update({ where: { id: bookingId }, data: { status: "CANCELLED", cancelledAt: new Date(), paymentStatus: "FAILED" } });
    redirect("/turnos?error=pago");
  }

  redirect(order.checkoutUrl);
}

export async function cancelBooking(form: FormData) {
  const user = await requireCustomer();
  const id = String(form.get("id") ?? "");
  const result = await db.$transaction(async (tx) => {
    const current = await tx.booking.findFirst({ where: { id, userId: user.id, status: { in: ["CONFIRMED", "HOLD"] }, localDate: { gte: dateAtUtc(bookingDates()[0])! } }, select: { status: true } });
    if (!current) return { changed: false, shouldSync: false };
    const changed = await tx.booking.updateMany({
      where: { id, userId: user.id, status: { in: ["CONFIRMED", "HOLD"] }, localDate: { gte: dateAtUtc(bookingDates()[0])! } },
      data: { status: "CANCELLED", cancelledAt: new Date(), paymentStatus: "CANCELLED" }
    });
    if (changed.count) await tx.auditLog.create({ data: { actorId: user.id, action: "booking.cancelled", subjectId: id } });
    return { changed: changed.count > 0, shouldSync: changed.count > 0 && current.status === "CONFIRMED" };
  });
  if (result.shouldSync) {
    await db.booking.update({ where: { id }, data: { syncState: "PENDING", syncedAt: null } });
    await syncBooking(id);
  }
  revalidatePath("/club");
  redirect("/club");
}
