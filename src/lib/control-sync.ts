import { db } from "./db";
import { syncServiceHistoryPoints } from "./points";

const CONTROL_BARBER_ID_ALIASES: Record<string, string> = {
  // Kairos Control usa este UUID para Benjamín de Pacheco 2.
  "bar-p2-benja": "bar_0786a73c-2b93-40bb-bc2e-af03cc302967",
  "bar-p1-lauti": "bar_3cf0e683-4a05-4e55-96f3-5cef07b50ab4"
};

function resolveControlBarberId(controlId: string | null | undefined) {
  const normalized = controlId?.trim();
  return normalized ? CONTROL_BARBER_ID_ALIASES[normalized] ?? normalized : null;
}

export type ControlMemberServiceRecord = {
  id: string;
  type: string;
  items: Array<{ name: string; quantity: number }>;
};

function controlTarget(pathname: string, memberId: string) {
  const bookingsUrl = process.env.KAIROS_CONTROL_BOOKINGS_URL;
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET;
  if (!bookingsUrl || !secret || secret.length < 32) return null;
  const target = new URL(bookingsUrl);
  if (target.protocol !== "https:") return null;
  target.pathname = pathname;
  target.search = `?memberId=${encodeURIComponent(memberId)}`;
  return { target, secret };
}

export async function fetchMemberServiceRecords(memberId: string): Promise<ControlMemberServiceRecord[] | null> {
  const config = controlTarget("/api/club-members/services", memberId);
  if (!config) return null;
  try {
    const response = await fetch(config.target, {
      method: "GET", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${config.secret}` }
    });
    if (response.status === 404) return null; // Ruta o socio no disponible: nunca equivale a cero ventas.
    if (!response.ok) return null;
    const payload = await response.json() as { records?: ControlMemberServiceRecord[] };
    return Array.isArray(payload.records) ? payload.records : null;
  } catch {
    return null;
  }
}

export function sourceIdsFromControlRecords(records: ControlMemberServiceRecord[]) {
  const validSourceIds = new Set<string>();
  for (const sale of records) {
    if (!["SERVICE", "PRODUCT"].includes(sale.type)) continue;
    if (sale.type === "PRODUCT") {
      validSourceIds.add(`${sale.id}:product`);
      continue;
    }
    sale.items.forEach((item, index) => {
      if (item.name?.trim() && Number.isInteger(item.quantity) && item.quantity > 0) {
        validSourceIds.add(`${sale.id}:${index}`);
      }
    });
  }
  return validSourceIds;
}

export async function fetchMemberServiceSourceIds(memberId: string): Promise<Set<string> | null> {
  const records = await fetchMemberServiceRecords(memberId);
  return records ? sourceIdsFromControlRecords(records) : null;
}

export async function reconcileMemberServices(userId: string) {

  const validSourceIds = await fetchMemberServiceSourceIds(userId);
  if (!validSourceIds) return { ok: false, deletedHistory: 0, removedPoints: 0 };
  const history = await db.serviceHistory.findMany({ where: { userId }, select: { id: true, sourceSaleId: true } });
  const staleHistoryIds = history.filter((record) => !validSourceIds.has(record.sourceSaleId)).map((record) => record.id);
  if (staleHistoryIds.length) await db.serviceHistory.deleteMany({ where: { id: { in: staleHistoryIds } } });
  const before = await db.pointsLedger.findMany({ where: { userId }, select: { id: true, kind: true, sourceServiceHistoryId: true } });
  await syncServiceHistoryPoints(userId);
  const after = await db.pointsLedger.findMany({ where: { userId }, select: { id: true, kind: true, sourceServiceHistoryId: true } });
  const afterIds = new Set(after.map((row) => row.id));
  const removedPoints = before.filter((row) => !afterIds.has(row.id)).length;
  return { ok: true, deletedHistory: staleHistoryIds.length, removedPoints };
}

export async function syncBooking(id: string): Promise<boolean> {
  const url = process.env.KAIROS_CONTROL_BOOKINGS_URL;
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET;
  if (!url || !secret || secret.length < 32) return false;
  const target = new URL(url);
  if (target.protocol !== "https:" || target.pathname !== "/api/club-bookings") return false;
  const booking = await db.booking.findUnique({ where: { id }, include: { user: { include: { profile: true } }, branch: true, barber: true } });
  const controlBarberId = resolveControlBarberId(booking?.barber.controlId);
  if (!booking || !booking.branch.controlId || !controlBarberId) return false;
  try {
    const response = await fetch(target, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify({
        id: booking.id, clubBookingId: booking.id, bookingId: booking.id, branchId: booking.branch.controlId, barberId: controlBarberId,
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

export async function syncBookingRequest(id: string): Promise<boolean> {
  const url = process.env.KAIROS_CONTROL_BOOKINGS_URL;
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET;
  if (!url || !secret || secret.length < 32) return false;
  const target = new URL(url);
  if (target.protocol !== "https:" || target.pathname !== "/api/club-bookings") return false;
  const booking = await db.booking.findUnique({ where: { id }, include: { user: { include: { profile: true } }, branch: true, barber: true } });
  const controlBarberId = resolveControlBarberId(booking?.barber.controlId);
  if (!booking || booking.status !== "PENDING_PAYMENT" || !booking.branch.controlId || !controlBarberId) return false;
  const sentLog = await db.auditLog.findFirst({ where: { subjectId: id, action: "booking.whatsapp_sent" }, orderBy: { createdAt: "desc" } });
  if (!sentLog) return false;
  try {
    const response = await fetch(target, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify({
        id: booking.id, clubBookingId: booking.id, bookingId: booking.id, branchId: booking.branch.controlId, barberId: controlBarberId,
        customerName: `${booking.user.profile?.firstName ?? ""} ${booking.user.profile?.lastName ?? ""}`.trim(),
        customerEmail: booking.user.email, customerPhone: booking.user.profile?.phone ?? "",
        localDate: booking.localDate.toISOString().slice(0, 10), startMinutes: booking.startMinutes,
        status: "PENDING_PAYMENT", serviceName: booking.serviceName ?? "",
        amountMinor: booking.amountMinor, depositMinor: booking.depositMinor,
        requestSentAt: sentLog.createdAt.toISOString(), createdAt: booking.createdAt.toISOString()
      })
    });
    if (!response.ok) return false;
    await db.booking.updateMany({ where: { id, status: "PENDING_PAYMENT" }, data: { syncState: "SYNCED", syncedAt: new Date() } });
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
