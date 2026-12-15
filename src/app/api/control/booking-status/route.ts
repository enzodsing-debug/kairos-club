import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const specialBookingDates = new Set(["2026-12-24", "2026-12-31"]);
const bookingBonusPoints = 10;

function bookingBonusLedgerId(bookingId: string) {
  return `booking-bonus-${bookingId}`;
}

function safeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

export async function POST(request: Request) {
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET ?? "";
  const supplied = request.headers.get("authorization") ?? "";
  if (secret.length < 32 || !supplied.startsWith("Bearer ") || !safeEqual(supplied.slice(7), secret)) return Response.json({ error: "No autorizado" }, { status: 401 });
  let payload: {
    id?: string;
    bookingId?: string;
    booking_id?: string;
    clubBookingId?: string;
    status?: string;
    booking?: { id?: string; status?: string };
  };
  try {
    payload = await request.json() as typeof payload;
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const id = String(
    payload.id ??
    payload.clubBookingId ??
    payload.bookingId ??
    payload.booking_id ??
    payload.booking?.id ??
    ""
  ).trim();
  const rawStatus = String(payload.status ?? payload.booking?.status ?? "").toUpperCase();
  const status = rawStatus === "CONFIRMED"
    ? "CONFIRMED"
    : ["CANCELLED", "REJECTED", "DECLINED"].includes(rawStatus)
      ? "CANCELLED"
      : "";
  if (!id || !status) return Response.json({ error: "Actualización inválida" }, { status: 400 });
  const booking = await db.booking.findUnique({ where: { id }, select: { id: true, status: true, userId: true, branchId: true, localDate: true } });
  if (!booking) return Response.json({ error: "Turno no encontrado" }, { status: 404 });
  if (booking.status !== "PENDING_PAYMENT" && booking.status !== status) return Response.json({ error: "El turno ya fue resuelto" }, { status: 409 });
  const bookingDate = booking.localDate.toISOString().slice(0, 10);
  const needsBookingBonus = status === "CONFIRMED" && specialBookingDates.has(bookingDate);
  if (booking.status !== status || needsBookingBonus) {
    await db.$transaction(async (tx) => {
      if (booking.status !== status) {
        await tx.booking.update({ where: { id }, data: { status, syncState: "SYNCED", syncedAt: new Date(), cancelledAt: status === "CANCELLED" ? new Date() : null } });
        await tx.auditLog.create({ data: { actorId: null, action: status === "CONFIRMED" ? "booking.control_confirmed" : "booking.control_rejected", subjectId: id } });
      }
      if (status === "CONFIRMED" && specialBookingDates.has(bookingDate)) {
        await tx.pointsLedger.upsert({
          where: { id: bookingBonusLedgerId(id) },
          create: {
            id: bookingBonusLedgerId(id),
            userId: booking.userId,
            branchId: booking.branchId,
            kind: "BOOKING_BONUS",
            pointsDelta: bookingBonusPoints,
            note: `Reserva confirmada para el ${bookingDate} · +${bookingBonusPoints} puntos`
          },
          update: {
            userId: booking.userId,
            branchId: booking.branchId,
            kind: "BOOKING_BONUS",
            pointsDelta: bookingBonusPoints,
            note: `Reserva confirmada para el ${bookingDate} · +${bookingBonusPoints} puntos`
          }
        });
      }
      if (status === "CANCELLED") {
        await tx.pointsLedger.deleteMany({ where: { id: bookingBonusLedgerId(id) } });
      }
    });
    revalidatePath("/club");
    revalidatePath("/ranking");
  }
  return Response.json({ ok: true, status });
}
