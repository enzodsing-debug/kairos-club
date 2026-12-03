"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, dateAtUtc } from "@/lib/booking";
import { requireCustomer } from "@/lib/session";
import { syncBooking } from "@/lib/control-sync";

export async function reserve(form: FormData) {
  if (!bookingEnabled) redirect("/turnos?estado=proximamente");
  const user = await requireCustomer();
  const branchSlug = String(form.get("branchSlug") ?? "los-troncos");
  const barberId = String(form.get("barberId") ?? "");
  const date = String(form.get("date") ?? "");
  const minutes = Number(form.get("minutes"));
  const path = `/turnos/los-troncos/${encodeURIComponent(barberId)}?branch=${encodeURIComponent(branchSlug)}&fecha=${encodeURIComponent(date)}`;
  const parsed = dateAtUtc(date);
  if (!parsed || !bookingDates().includes(date) || !Number.isInteger(minutes)) redirect("/turnos?error=fecha");
  const barber = await db.barber.findFirst({ where: { id: barberId, active: true, branch: { slug: branchSlug, active: true } } });
  if (!barber) redirect("/turnos?error=barbero");
  const occupied = await db.booking.findMany({ where: { barberId, localDate: parsed, status: "CONFIRMED" }, select: { startMinutes: true } });
  if (!availableSlots(date, occupied.map((item) => item.startMinutes)).includes(minutes)) redirect(`${path}&error=ocupado`);
  let bookingId = "";
  try {
    await db.$transaction(async (tx) => {
      const booking = await tx.booking.create({ data: { userId: user.id, branchId: barber.branchId, barberId, localDate: parsed, startMinutes: minutes } });
      bookingId = booking.id;
      await tx.auditLog.create({ data: { actorId: user.id, action: "booking.confirmed", subjectId: booking.id } });
    });
  } catch (error) {
    // La restricción única parcial impide dos reservas simultáneas para el mismo barbero y horario.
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
