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
  let payload: { id?: string; status?: string };
  try { payload = await request.json() as { id?: string; status?: string }; } catch { return Response.json({ error: "JSON inválido" }, { status: 400 }); }
  const id = String(payload.id ?? "").trim();
  const status = payload.status === "CONFIRMED" ? "CONFIRMED" : payload.status === "CANCELLED" ? "CANCELLED" : "";
  if (!id || !status) return Response.json({ error: "Actualización inválida" }, { status: 400 });
  const booking = await db.booking.findUnique({ where: { id }, select: { id: true, status: true, userId: true, branchId: true, localDate: true } });
  if (!booking) return Response.json({ error: "Turno no encontrado" }, { status: 404 });
  if (booking.status !== "PENDING_PAYMENT" && booking.status !== status) return Response.json({ error: "El turno ya fue resuelto" }, { status: 409 });
  if (booking.status !== status) {
    await db.$transaction(async (tx) => {
      await tx.booking.update({ where: { id }, data: { status, syncState: "SYNCED", syncedAt: new Date(), cancelledAt: status === "CANCELLED" ? new Date() : null } });
      await tx.auditLog.create({ data: { actorId: null, action: status === "CONFIRMED" ? "booking.control_confirmed" : "booking.control_rejected", subjectId: id } });
    });
    revalidatePath("/club");
  }
  return Response.json({ ok: true, status });
}
