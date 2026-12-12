import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/session";
import { db } from "@/lib/db";
import { bookingWhatsAppMessage, bookingWhatsAppUrl } from "@/lib/whatsapp";
import { syncBookingRequest } from "@/lib/control-sync";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireCustomer();
  const { id } = await params;
  const booking = await db.booking.findFirst({ where: { id, userId: user.id }, include: { branch: true, barber: true } });
  if (!booking) return NextResponse.redirect(new URL("/turnos?error=solicitud", new URL(_request.url).origin));
  if (booking.status !== "PENDING_PAYMENT" || (booking.expiresAt && booking.expiresAt <= new Date())) {
    return NextResponse.redirect(new URL(`/turnos/solicitud/${encodeURIComponent(id)}?error=expired`, new URL(_request.url).origin));
  }

  const date = booking.localDate.toISOString().slice(0, 10);
  const message = bookingWhatsAppMessage({
    firstName: user.profile.firstName,
    lastName: user.profile.lastName,
    branchName: booking.branch.name,
    barberName: booking.barber.name,
    serviceName: booking.serviceName ?? "Servicio seleccionado",
    date,
    startMinutes: booking.startMinutes,
    totalMinor: booking.amountMinor,
    depositMinor: booking.depositMinor
  });
  const whatsapp = bookingWhatsAppUrl(booking.branch.phone, message);
  if (!whatsapp) return NextResponse.redirect(new URL(`/turnos/solicitud/${encodeURIComponent(id)}?error=whatsapp`, new URL(_request.url).origin));

  const existingLog = await db.auditLog.findFirst({ where: { subjectId: id, action: "booking.whatsapp_sent" }, select: { id: true } });
  if (!existingLog) {
    await db.auditLog.create({ data: { actorId: user.id, action: "booking.whatsapp_sent", subjectId: id } });
  }
  const synced = await syncBookingRequest(id);
  if (!synced) return NextResponse.redirect(new URL(`/turnos/solicitud/${encodeURIComponent(id)}?sent=0`, new URL(_request.url).origin));

  return NextResponse.redirect(whatsapp);
}
