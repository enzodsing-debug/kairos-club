import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/shell";
import { requireCustomer } from "@/lib/session";
import { db } from "@/lib/db";
import { bookingWhatsAppMessage, bookingWhatsAppUrl } from "@/lib/whatsapp";
import { formatArsMinor } from "@/lib/service-catalog";
import { formatMinutes } from "@/lib/booking";

export const dynamic = "force-dynamic";

export default async function BookingRequest({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCustomer();
  const { id } = await params;
  const booking = await db.booking.findFirst({ where: { id, userId: user.id }, include: { branch: true, barber: true } });
  if (!booking) notFound();
  const date = booking.localDate.toISOString().slice(0, 10);
  const message = bookingWhatsAppMessage({
    firstName: user.profile.firstName, lastName: user.profile.lastName, branchName: booking.branch.name,
    barberName: booking.barber.name, serviceName: booking.serviceName ?? "Servicio seleccionado",
    date, startMinutes: booking.startMinutes, totalMinor: booking.amountMinor, depositMinor: booking.depositMinor
  });
  const whatsapp = bookingWhatsAppUrl(booking.branch.phone, message);
  return <section className="container page"><PageHeading kicker="Solicitud de turno" title="Casi está listo"><p>Enviá el mensaje a la barbería y adjuntá el comprobante de la seña.</p></PageHeading>
    <article className="panel stack">
      <h2>{booking.branch.name} · {booking.barber.name}</h2>
      <p>{booking.serviceName ?? "Servicio seleccionado"} · {new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(booking.localDate)} · {formatMinutes(booking.startMinutes)}</p>
      {booking.amountMinor !== null && <p><strong>Total web: {formatArsMinor(booking.amountMinor)}</strong>{booking.depositMinor !== null && <> · Seña: {formatArsMinor(booking.depositMinor)}</>}</p>}
      <p className="muted">El horario queda reservado provisoriamente durante 30 minutos. La cajera lo confirma cuando recibe y verifica el comprobante.</p>
      {whatsapp ? <a className="button primary" href={whatsapp} target="_blank" rel="noreferrer">Enviar solicitud por WhatsApp</a> : <p role="alert">La sucursal todavía no tiene cargado un teléfono de WhatsApp.</p>}
      {!process.env.KAIROS_PAYMENT_ALIAS && <p className="muted">El alias todavía no está configurado en la web; la cajera te lo indicará por WhatsApp.</p>}
      <Link className="back-link" href="/club">Volver a mi cuenta</Link>
    </article>
  </section>;
}
