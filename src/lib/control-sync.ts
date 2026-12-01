import { db } from "./db";

export async function syncBooking(id: string): Promise<boolean> {
  const url = process.env.KAIROS_CONTROL_BOOKINGS_URL;
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET;
  if (!url || !secret || secret.length < 32) return false;
  const target = new URL(url);
  if (target.protocol !== "https:" || target.pathname !== "/api/club-bookings") return false;
  const booking = await db.booking.findUnique({ where: { id }, include: { user: { include: { profile: true } }, branch: true, barber: true } });
  if (!booking || !booking.branch.controlId || !booking.barber.controlId) return false;
  try {
    const response = await fetch(target, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify({
        id: booking.id, branchId: booking.branch.controlId, barberId: booking.barber.controlId,
        customerName: `${booking.user.profile?.firstName ?? ""} ${booking.user.profile?.lastName ?? ""}`.trim(),
        customerEmail: booking.user.email, customerPhone: booking.user.profile?.phone ?? "",
        localDate: booking.localDate.toISOString().slice(0, 10), startMinutes: booking.startMinutes,
        status: booking.status, createdAt: booking.createdAt.toISOString()
      })
    });
    if (!response.ok) return false;
    await db.booking.updateMany({ where: { id, status: booking.status }, data: { syncState: "SYNCED", syncedAt: new Date() } });
    return true;
  } catch { return false; }
}

export async function syncMember(id: string): Promise<boolean> {
  const bookingsUrl = process.env.KAIROS_CONTROL_BOOKINGS_URL;
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET;
  if (!bookingsUrl || !secret || secret.length < 32) return false;
  const target = new URL(bookingsUrl);
  if (target.protocol !== "https:" || target.pathname !== "/api/club-bookings") return false;
  target.pathname = "/api/club-members";
  const user = await db.user.findUnique({ where: { id, role: "CUSTOMER" }, include: { profile: { include: { preferredBranch: true, favoriteBarber: true } } } });
  if (!user?.profile) return false;
  try {
    const response = await fetch(target, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify({ id: user.id, email: user.email,
        fullName: `${user.profile.firstName} ${user.profile.lastName}`.trim(), phone: user.profile.phone ?? "",
        birthDate: user.profile.birthDate?.toISOString().slice(0, 10) ?? null,
        preferredBranchId: user.profile.preferredBranch?.controlId ?? null,
        favoriteBarberId: user.profile.favoriteBarber?.controlId ?? null,
        registeredAt: user.createdAt.toISOString() }) });
    if (!response.ok) return false;
    await db.user.update({ where: { id }, data: { memberSyncState: "SYNCED", memberSyncedAt: new Date() } });
    return true;
  } catch { return false; }
}
