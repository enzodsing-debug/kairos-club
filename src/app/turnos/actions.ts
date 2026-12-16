"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, bookingEndMinutesForBarber, bookingExpiresAt, bookingSlotMinutesForBarber, dateAtUtc } from "@/lib/booking";
import { requireCustomer } from "@/lib/session";
import { syncBooking, syncBookingRequest } from "@/lib/control-sync";
import { effectiveServicePriceMinor, webReservationPriceMinor } from "@/lib/service-catalog";
import { effectiveBarberServicePriceMinor } from "@/lib/barbers";

export async function reserve(form: FormData) {
  if (!bookingEnabled) redirect("/turnos?estado=proximamente");
  const user = await requireCustomer();
  const branchSlug = String(form.get("branchSlug") ?? "los-troncos");
  const requestedBarberId = String(form.get("barberId") ?? "");
  const serviceId = String(form.get("serviceId") ?? "");
  const date = String(form.get("date") ?? "");
  const minutes = Number(form.get("minutes"));
  const path = `/turnos/los-troncos/${encodeURIComponent(requestedBarberId)}?branch=${encodeURIComponent(branchSlug)}&fecha=${encodeURIComponent(date)}&servicio=${encodeURIComponent(serviceId)}`;
  const parsed = dateAtUtc(date);
  if (!parsed || !bookingDates().includes(date) || !Number.isInteger(minutes)) redirect("/turnos?error=fecha");

  const branch = await db.branch.findFirst({ where: { slug: branchSlug, active: true }, select: { id: true, slug: true } });
  if (!branch) redirect("/turnos?error=sucursal");

  let barber = requestedBarberId === "cualquiera"
    ? null
    : await db.barber.findFirst({ where: { id: requestedBarberId, active: true, branchId: branch.id } });

  if (requestedBarberId === "cualquiera") {
    const barbers = await db.barber.findMany({ where: { branchId: branch.id, active: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }] });
    const occupied = await db.booking.findMany({
      where: {
        barberId: { in: barbers.map((item) => item.id) },
        localDate: parsed,
        OR: [{ status: "CONFIRMED" }, { status: "PENDING_PAYMENT", expiresAt: { gt: new Date() } }]
      },
      select: { barberId: true, startMinutes: true }
    });
    const occupiedByBarber = new Map<string, number[]>();
    for (const item of occupied) occupiedByBarber.set(item.barberId, [...(occupiedByBarber.get(item.barberId) ?? []), item.startMinutes]);
    const candidates = barbers
      .map((item) => ({ barber: item, occupied: occupiedByBarber.get(item.id) ?? [] }))
      .filter((item) => availableSlots(date, item.occupied, new Date(), bookingSlotMinutesForBarber(item.barber), bookingEndMinutesForBarber(item.barber)).includes(minutes))
      .sort((left, right) => left.occupied.length - right.occupied.length || left.barber.displayOrder - right.barber.displayOrder || left.barber.name.localeCompare(right.barber.name, "es"));
    barber = candidates[0]?.barber ?? null;
  }

  if (!barber) redirect(`${path}&error=ocupado`);
  const offering = await db.branchService.findUnique({
    where: { serviceId_branchId: { serviceId, branchId: branch.id } },
    include: { service: true }
  });
  if (!offering?.active || !offering.service.active || offering.priceMinor === null) redirect(`${path}&error=servicio`);
  const occupied = await db.booking.findMany({
    where: { barberId: barber.id, localDate: parsed, OR: [{ status: "CONFIRMED" }, { status: "PENDING_PAYMENT", expiresAt: { gt: new Date() } }] },
    select: { startMinutes: true }
  });
  if (!availableSlots(date, occupied.map((item) => item.startMinutes), new Date(), bookingSlotMinutesForBarber(barber), bookingEndMinutesForBarber(barber)).includes(minutes)) redirect(`${path}&error=ocupado`);
  const localPriceMinor = effectiveBarberServicePriceMinor(
    offering.service.name,
    effectiveServicePriceMinor(offering.service.name, offering.priceMinor, branch.slug),
    barber
  );
  const totalMinor = webReservationPriceMinor(localPriceMinor);
  const depositMinor = totalMinor === null ? null : Math.ceil(totalMinor / 2);
  let bookingId = "";
  try {
    await db.$transaction(async (tx) => {
      await tx.booking.updateMany({ where: { barberId: barber.id, localDate: parsed, status: "PENDING_PAYMENT", expiresAt: { lte: new Date() } }, data: { status: "EXPIRED" } });
      const booking = await tx.booking.create({ data: {
        userId: user.id, branchId: branch.id, barberId: barber.id, serviceId, serviceName: offering.service.name,
        amountMinor: totalMinor, depositMinor, localDate: parsed, startMinutes: minutes,
        status: "PENDING_PAYMENT", expiresAt: bookingExpiresAt()
      } });
      bookingId = booking.id;
      await tx.auditLog.create({ data: { actorId: user.id, action: "booking.requested_payment", subjectId: booking.id } });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") redirect(`${path}&error=ocupado`);
    throw error;
  }
  revalidatePath("/club");
  redirect(`/turnos/solicitud/${bookingId}`);
}

export async function markWhatsAppSent(form: FormData) {
  const user = await requireCustomer();
  const id = String(form.get("id") ?? "").trim();
  const booking = await db.booking.findFirst({
    where: { id, userId: user.id, status: "PENDING_PAYMENT", expiresAt: { gt: new Date() } }
  });
  if (!booking) redirect(`/turnos/solicitud/${encodeURIComponent(id)}?error=expired`);
  const alreadySent = await db.auditLog.findFirst({ where: { subjectId: id, action: "booking.whatsapp_sent" }, select: { id: true } });
  if (!alreadySent) await db.auditLog.create({ data: { actorId: user.id, action: "booking.whatsapp_sent", subjectId: id } });
  const synced = await syncBookingRequest(id);
  redirect(`/turnos/solicitud/${encodeURIComponent(id)}?sent=${synced ? "1" : "0"}`);
}

export async function cancelBooking(form: FormData) {
  const user = await requireCustomer();
  const id = String(form.get("id") ?? "");
  const booking = await db.booking.findFirst({ where: { id, userId: user.id, status: { in: ["PENDING_PAYMENT", "CONFIRMED"] } } });
  if (!booking) redirect("/club");
  const cancelled = await db.$transaction(async (tx) => {
    const changed = await tx.booking.updateMany({ where: { id, userId: user.id, status: { in: ["PENDING_PAYMENT", "CONFIRMED"] }, localDate: { gte: dateAtUtc(bookingDates()[0])! } }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    if (changed.count) await tx.auditLog.create({ data: { actorId: user.id, action: "booking.cancelled", subjectId: id } });
    return changed.count > 0;
  });
  if (cancelled && booking.status === "CONFIRMED") {
    await db.pointsLedger.deleteMany({ where: { id: `booking-bonus-${id}` } });
    await db.booking.update({ where: { id }, data: { syncState: "PENDING", syncedAt: null } });
    await syncBooking(id);
  }
  revalidatePath("/club");
  redirect("/club");
}
