import { db } from "@/lib/db";
import { dateAtUtc } from "@/lib/booking";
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

  let booking = id
    ? await db.booking.findUnique({
        where: { id },
        select: { id: true, status: true, userId: true, branchId: true, localDate: true }
      })
    : null;

  // Fallback robusto: si Caja no conserva el ID de Club, se identifica por
  // sucursal + barbero + fecha + hora, que es la combinación del turno.
  if (!booking) {
    const branchRef = String(payload.branchId ?? payload.branch_id ?? payload.booking?.branchId ?? "").trim();
    const barberRef = String(payload.barberId ?? payload.barber_id ?? payload.booking?.barberId ?? "").trim();
    const date = String(payload.localDate ?? payload.local_date ?? payload.date ?? "").trim();
    const minutes = Number(payload.startMinutes ?? payload.start_minutes ?? payload.minutes ?? payload.booking?.startMinutes);
    const parsedDate = dateAtUtc(date);

    if (branchRef && barberRef && parsedDate && Number.isInteger(minutes)) {
      const branch = await db.branch.findFirst({
        where: { OR: [{ id: branchRef }, { controlId: branchRef }] },
        select: { id: true }
      });
      const barber = await db.barber.findFirst({
        where: { OR: [{ id: barberRef }, { controlId: barberRef }] },
        select: { id: true }
      });
      if (branch && barber) {
        booking = await db.booking.findFirst({
          where: {
            branchId: branch.id,
            barberId: barber.id,
            localDate: parsedDate,
            startMinutes: minutes,
            status: { in: ["PENDING_PAYMENT", "CONFIRMED"] }
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, status: true, userId: true, branchId: true, localDate: true }
        });
      }
    }
  }

  if (!booking) return Response.json({ error: "Turno no encontrado" }, { status: 404 });

  // Caja puede confirmar un pendiente y también cancelar una confirmación
  // existente. Los estados finales no se reabren accidentalmente.
  if (booking.status !== status && !["PENDING_PAYMENT", "CONFIRMED"].includes(booking.status)) {
    return Response.json({ error: "El turno ya fue resuelto" }, { status: 409 });
  }

  const bookingDate = booking.localDate.toISOString().slice(0, 10);
  const needsBookingBonus = status === "CONFIRMED" && specialBookingDates.has(bookingDate);

  await db.$transaction(async (tx) => {
    if (booking.status !== status) {
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status,
          syncState: "SYNCED",
          syncedAt: new Date(),
          cancelledAt: status === "CANCELLED" ? new Date() : null
        }
      });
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

  revalidatePath("/turnos");
  revalidatePath("/turnos/los-troncos");
  revalidatePath("/club");
  revalidatePath("/ranking");
  return Response.json({ ok: true, status, bookingId: booking.id });
}
