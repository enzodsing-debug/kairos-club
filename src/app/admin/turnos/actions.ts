"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { syncBooking, syncMember } from "@/lib/control-sync";
import { requireAdmin } from "@/lib/session";

export async function retryBookings() {
  await requireAdmin();
  const pending = await db.booking.findMany({ where: { syncState: "PENDING" }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 50 });
  for (const booking of pending) await syncBooking(booking.id);
  const members = await db.user.findMany({ where: { role: "CUSTOMER", memberSyncState: "PENDING" }, select: { id: true }, orderBy: { createdAt: "asc" }, take: 50 });
  for (const member of members) await syncMember(member.id);
  revalidatePath("/admin/turnos");
  redirect("/admin/turnos");
}
