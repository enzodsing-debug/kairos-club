"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, bookingExpiresAt, dateAtUtc } from "@/lib/booking";
import { requireCustomer } from "@/lib/session";
import { syncBooking } from "@/lib/control-sync";
import { webReservationPriceMinor } from "@/lib/service-catalog";

export async function reserve(form: FormData) {
  if (!bookingEnabled) redirect("/turnos?estado=proximamente");
  const user = await requireCustomer();
  const branchSlug = String(form.get("branchSlug") ?? "los-troncos");
  const barberId = String(form.get("barberId") ?? "");
  const serviceId = String(form.get("serviceId") ?? "");
  const date = String(form.get("date") ?? "");
  const minutes = Number(form.get("minutes"));
  const path = `/turnos/los-troncos/${encodeURIComponent(barberId)}?branch=${encodeURIComponent(branchSlug)}&fecha=${encodeURIComponent(date)}&servicio=${encodeURIComponent(serviceId)}`;
  const parsed = dateAtUtc(date);
  if (!parsed || !bookingDates().includes(date) || !Number.isInteger(minutes)) redirect("/turnos?error=fecha");
  const barber = await db.barber.findFirst({ where: { id: barberId, active: true, branch: { slug: branchSlug, active: true } } });
  if (!barber) redirect("/turnos?error=barbero");
  const offering = await db.branchService.findUnique({
    where: { serviceId_branchId: { serviceId, branchId: barber.branchId } },
    include: { service: true }
  });
  if (!offering?.active || !offering.service.active || offering.priceMinor === null) redirect(`${path}&error=servicio`);
  const occupied = await db.booking.findMany({
    where: { barberId, localDate: parsed, OR: [{ status: "CONFIRMED" }, { status: "PENDING_PAYMENT", expiresAt: { gt: new Date() } }] },
    select: { startMinutes: true }
  });
  if (!availableSlots(date, occupied.map((item) => item.startMinutes)).includes(minutes)) redirect(`${path}&error=ocupado`);
  const totalMinor = webReservationPriceMinor(offering.priceMinor);
  const depositMinor = totalMinor === null ? null : Math.ceil(totalMinor / 2);
  let bookingId = "";
  try {
    await db.$transaction(async (tx) => {
      await tx.booking.updateMany({ where: { barberId, localDate: parsed, status: "PENDING_PAYMENT", expiresAt: { lte: new Date() } }, data: { status: "EXPIRED" } });
      const booking = await tx.booking.create({ data: {
        userId: user.id, branchId: barber.branchId, barberId, serviceId, serviceName: offering.service.name,
        amountMinor: totalMinor, depositMinor, localDate: parsed, startMinutes: minutes,
        status: "PENDING_PAYMENT", expiresAt: bookingExpiresAt()
      } });
      bookingId = booking.id;
      await tx.auditLog.create({ data: { actorId: user.id, action: "booking.requested_payment", subjectId: booking.id } });
    });
  } catch (error) {
    // La restricción única parcial impide dos reservas simultáneas para el mismo barbero y horario.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") redirect(`${path}&error=ocupado`);
    throw error;
  }
  revalidatePath("/club");
  redirect(`/turnos/solicitud/${bookingId}`);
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
    await db.booking.update({ where: { id }, data: { syncState: "PENDING", syncedAt: null } });
    await syncBooking(id);
  }
  revalidatePath("/club");
  redirect("/club");
}
