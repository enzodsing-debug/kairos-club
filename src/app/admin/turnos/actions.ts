"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { syncBooking, syncMember } from "@/lib/control-sync";
import { requireAdmin } from "@/lib/session";

export async function retryBookings() {
  await requireAdmin();
  const pending = await db.booking.findMany({ where: { syncState: "PENDING", status: { in: ["CONFIRMED", "CANCELLED"] } }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 50 });
  for (const booking of pending) await syncBooking(booking.id);
  const members = await db.user.findMany({ where: { role: "CUSTOMER", memberSyncState: "PENDING" }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 50 });
  for (const member of members) await syncMember(member.id);
  revalidatePath("/admin/turnos");
  redirect("/admin/turnos");
}

export async function confirmBooking(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const booking = await db.booking.findFirst({ where: { id, status: "PENDING_PAYMENT", OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } });
  if (!booking) redirect("/admin/turnos?error=expirado");
  await db.$transaction(async (tx) => {
    await tx.booking.update({ where: { id }, data: { status: "CONFIRMED", expiresAt: null, syncState: "PENDING", syncedAt: null } });
    await tx.auditLog.create({ data: { actorId: admin.id, action: "booking.confirmed", subjectId: id } });
  });
  await syncBooking(id);
  revalidatePath("/admin/turnos");
  revalidatePath("/club");
  redirect("/admin/turnos");
}

export async function rejectBooking(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const changed = await db.booking.updateMany({ where: { id, status: "PENDING_PAYMENT" }, data: { status: "CANCELLED", cancelledAt: new Date() } });
  if (changed.count) await db.auditLog.create({ data: { actorId: admin.id, action: "booking.rejected", subjectId: id } });
  revalidatePath("/admin/turnos");
  redirect("/admin/turnos");
}
