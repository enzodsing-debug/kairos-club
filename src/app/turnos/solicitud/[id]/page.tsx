import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/shell";
import { requireCustomer } from "@/lib/session";
import { db } from "@/lib/db";
import { bookingWhatsAppMessage, bookingWhatsAppUrl } from "@/lib/whatsapp";
import { formatArsMinor } from "@/lib/service-catalog";
import { formatMinutes } from "@/lib/booking";
import { syncBookingRequest } from "@/lib/control-sync";

export const dynamic = "force-dynamic";

export default async function BookingRequest({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string; error?: string }> }) {
  const user = await requireCustomer();
  const { id } = await params;
  const query = await searchParams;
  const booking = await db.booking.findFirst({ where: { id, userId: user.id }, include: { branch: true, barber: true } });
  if (!booking) notFound();
  const date = booking.localDate.toISOString().slice(0, 10);
  const message = bookingWhatsAppMessage({
    firstName: user.profile.firstName, lastName: user.profile.lastName, branchName: booking.branch.name,
    barberName: booking.barber.name, serviceName: booking.serviceName ?? "Servicio seleccionado",
    date, startMinutes: booking.startMinutes, totalMinor: booking.amountMinor, depositMinor: booking.depositMinor
  });
  const whatsapp = bookingWhatsAppUrl(booking.branch.phone, message);
  const whatsappStartUrl = `/turnos/solicitud/${encodeURIComponent(booking.id)}/whatsapp`;
  const sentLog = await db.auditLog.findFirst({ where: { subjectId: booking.id, action: "booking.whatsapp_sent" }, select: { id: true } });
  const retriedSync = booking.status === "PENDING_PAYMENT" && sentLog && booking.syncState === "PENDING"
    ? await syncBookingRequest(booking.id)
    : null;
  const requestSynced = booking.syncState === "SYNCED" || retriedSync === true;
  return <section className="container page"><PageHeading kicker="Solicitud de turno" title="Casi está listo"><p>Enviá el mensaje a la barbería y adjuntá el comprobante de la seña.</p></PageHeading>
    <article className="panel stack">
      <h2>{booking.branch.name} · {booking.barber.name}</h2>
      <p>{booking.serviceName ?? "Servicio seleccionado"} · {new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(booking.localDate)} · {formatMinutes(booking.startMinutes)}</p>
      {booking.amountMinor !== null && <p><strong>Total web: {formatArsMinor(booking.amountMinor)}</strong>{booking.depositMinor !== null && <> · Seña: {formatArsMinor(booking.depositMinor)}</>}</p>}
      <p className="muted">El horario queda reservado provisoriamente durante 30 minutos. La cajera lo confirma cuando recibe y verifica el comprobante.</p>
      {query.error === "expired" && <p role="alert">La solicitud venció. Volvé a elegir otro horario.</p>}
      {query.sent === "0" && !requestSynced && <p role="alert">No pudimos avisar a la sucursal en este momento. Intentá nuevamente.</p>}
      {booking.status === "CONFIRMED" ? <p role="status"><strong>Turno confirmado.</strong> La sucursal ya validó tu reserva.</p> : sentLog && requestSynced ? <p role="status"><strong>Solicitud enviada a Kairos Control.</strong> La cajera está revisando el comprobante.</p> : whatsapp ? <><a className="button primary" href={whatsappStartUrl} target="_blank" rel="noreferrer">Abrir WhatsApp y enviar</a><p className="muted">Al abrir WhatsApp, la solicitud aparece automáticamente en Kairos Control para que la cajera revise el pago y confirme o rechace el turno.</p></> : <p role="alert">La sucursal todavía no tiene cargado un teléfono de WhatsApp.</p>}
      {!process.env.KAIROS_PAYMENT_ALIAS && <p className="muted">El alias todavía no está configurado en la web; la cajera te lo indicará por WhatsApp.</p>}
      <Link className="back-link" href="/club">Volver a mi cuenta</Link>
    </article>
  </section>;
}
