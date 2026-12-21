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

type StatusPayload = {
  id?: string;
  bookingId?: string;
  booking_id?: string;
  clubBookingId?: string;
  status?: string;
  branchId?: string;
  branch_id?: string;
  barberId?: string;
  barber_id?: string;
  localDate?: string;
  local_date?: string;
  date?: string;
  startMinutes?: number | string;
  start_minutes?: number | string;
  minutes?: number | string;
  booking?: {
    id?: string;
    status?: string;
    branchId?: string;
    barberId?: string;
    localDate?: string;
    startMinutes?: number | string;
  };
};

export async function POST(request: Request) {
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET ?? "";
  const supplied = request.headers.get("authorization") ?? "";
  if (secret.length < 32 || !supplied.startsWith("Bearer ") || !safeEqual(supplied.slice(7), secret)) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  let payload: StatusPayload;
  try {
    payload = await request.json() as StatusPayload;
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
  if (!status) return Response.json({ error: "Actualización inválida" }, { status: 400 });

  const booking = id
    ? await db.booking.findUnique({
        where: { id },
        select: { id: true, status: true, userId: true, branchId: true, barberId: true, localDate: true, startMinutes: true }
      })
    : null;

  if (!booking) return Response.json({ error: "Turno no encontrado" }, { status: 404 });

  // Control puede corregir una decisión anterior, incluso tras vencer la
  // solicitud. El índice único del horario protege contra reservas simultáneas.
  if (booking.status !== status && !["PENDING_PAYMENT", "CONFIRMED", "CANCELLED", "EXPIRED"].includes(booking.status)) {
    return Response.json({ error: "Estado de turno inválido" }, { status: 409 });
  }

  const bookingDate = booking.localDate.toISOString().slice(0, 10);

  try {
  await db.$transaction(async (tx) => {
    if (status === "CONFIRMED") {
      // Match the booking creation flow: expired payment holds release the slot.
      await tx.booking.updateMany({
        where: {
          id: { not: booking.id }, barberId: booking.barberId,
          localDate: booking.localDate, startMinutes: booking.startMinutes,
          status: "PENDING_PAYMENT", expiresAt: { lte: new Date() }
        },
        data: { status: "EXPIRED", syncState: "PENDING", syncedAt: null }
      });
    }
    if (booking.status !== status) {
      const changed = await tx.booking.updateMany({
        where: { id: booking.id, status: booking.status },
        data: {
          status,
          expiresAt: null,
          syncState: "SYNCED",
          syncedAt: new Date(),
          cancelledAt: status === "CANCELLED" ? new Date() : null
        }
      });
      if (changed.count !== 1) throw new Error("BOOKING_CHANGED");
      await tx.auditLog.create({
        data: {
          actorId: null,
          action: status === "CONFIRMED" ? "booking.control_confirmed" : "booking.control_rejected",
          subjectId: booking.id
        }
      });
    } else {
      // Una confirmación repetida también deja el registro marcado como
      // sincronizado, sin duplicar puntos ni crear otro turno.
      await tx.booking.update({
        where: { id: booking.id },
        data: { syncState: "SYNCED", syncedAt: new Date() }
      });
    }

    if (status === "CONFIRMED" && specialBookingDates.has(bookingDate)) {
      await tx.pointsLedger.upsert({
        where: { id: bookingBonusLedgerId(booking.id) },
        create: {
          id: bookingBonusLedgerId(booking.id),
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
      await tx.pointsLedger.deleteMany({ where: { id: bookingBonusLedgerId(booking.id) } });
    }
  });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      const conflict = await db.booking.findFirst({
        where: { id: { not: booking.id }, barberId: booking.barberId,
          localDate: booking.localDate, startMinutes: booking.startMinutes,
          status: { in: ["PENDING_PAYMENT", "CONFIRMED"] } },
        select: { id: true, status: true, expiresAt: true }
      });
      return Response.json({ error: `El horario ya está ocupado por otra reserva (${conflict?.id ?? "desconocida"} · ${conflict?.status ?? "desconocido"} · vence ${conflict?.expiresAt?.toISOString() ?? "sin vencimiento"})`, conflict }, { status: 409 });
    }
    if (error instanceof Error && error.message === "BOOKING_CHANGED") {
      return Response.json({ error: "El turno cambió durante la sincronización" }, { status: 409 });
    }
    throw error;
  }

  revalidatePath("/turnos");
  revalidatePath("/turnos/los-troncos");
  revalidatePath("/club");
  revalidatePath("/ranking");
  return Response.json({ ok: true, status, bookingId: booking.id });
}
