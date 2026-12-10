import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, dateAtUtc, formatMinutes, openingWindow } from "@/lib/booking";
import { reserve } from "@/app/turnos/actions";
import { formatArsMinor, webReservationPriceMinor } from "@/lib/service-catalog";

export const dynamic = "force-dynamic";

export default async function Calendar({ params, searchParams }: { params: Promise<{ barberId: string }>; searchParams: Promise<{ branch?: string; fecha?: string; servicio?: string; error?: string }> }) {
  const { barberId } = await params;
  const query = await searchParams;
  if (!bookingEnabled) return <section className="container page"><Link className="back-link" href="/turnos">← Volver a sucursales</Link><PageHeading kicker="Reservas" title="Próximamente"><p>La agenda online está temporalmente pausada.</p></PageHeading></section>;
  const branchSlug = ["los-troncos", "pacheco-1", "pacheco-2"].includes(query.branch ?? "") ? query.branch! : "los-troncos";
  const barber = await db.barber.findFirst({ where: { id: barberId, active: true, branch: { slug: branchSlug, active: true } }, include: { branch: true } });
  if (!barber) notFound();
  const services = await db.branchService.findMany({
    where: { branchId: barber.branchId, active: true, priceMinor: { not: null }, service: { active: true } },
    include: { service: true }, orderBy: { service: { displayOrder: "asc" } }
  });
  const dates = bookingDates();
  const date = dates.includes(query.fecha ?? "") ? query.fecha! : dates[0];
  const selectedService = services.find((item) => item.serviceId === query.servicio) ?? services[0];
  const occupied = await db.booking.findMany({ where: { barberId, localDate: dateAtUtc(date)!, OR: [{ status: "CONFIRMED" }, { status: "PENDING_PAYMENT", expiresAt: { gt: new Date() } }] }, select: { startMinutes: true } });
  const slots = availableSlots(date, occupied.map((booking) => booking.startMinutes));
  return <section className="container page"><PageHeading kicker={barber.branch.name} title={`Turno con ${barber.name}`}><p>Agenda especial: 24 y 31 de diciembre, de 07:00 a 22:00. Cada turno dura 30 minutos.</p></PageHeading>
    <Link className="back-link" href={`/turnos/los-troncos?branch=${branchSlug}`}>← Cambiar barbero</Link>
    <div className="stack panel"><h2>Elegí el día</h2><div className="date-grid">{dates.map((item) => <Link className={`date-chip ${item === date ? "selected" : ""}`} href={`/turnos/los-troncos/${barberId}?branch=${branchSlug}&fecha=${item}${selectedService ? `&servicio=${selectedService.serviceId}` : ""}`} key={item}>
      {new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(dateAtUtc(item)!)}
    </Link>)}</div>
    {query.error && <p role="alert">{query.error === "servicio" ? "Elegí un servicio válido para reservar." : "Ese horario ya no está disponible. Elegí otro."}</p>}
    {!services.length ? <p>No hay servicios habilitados para reservar en esta sucursal.</p> : <form action={reserve} className="stack">
      <input type="hidden" name="branchSlug" value={branchSlug} /><input type="hidden" name="barberId" value={barberId} /><input type="hidden" name="date" value={date} />
      <label htmlFor="serviceId"><strong>Elegí el servicio</strong></label>
      <select id="serviceId" name="serviceId" defaultValue={selectedService?.serviceId ?? ""} required>
        {services.map((item) => { const total = webReservationPriceMinor(item.priceMinor); return <option value={item.serviceId} key={item.serviceId}>{item.service.name} · {total === null ? "precio a confirmar" : `${formatArsMinor(total)} con adicional web`}</option>; })}
      </select>
      <p className="muted">La seña es del 50% del precio web. El saldo se abona en el local.</p>
      <h2>Horarios disponibles</h2>
      {!openingWindow(date) ? <p>Domingos cerrado.</p> : slots.length === 0 ? <p>No quedan horarios disponibles este día.</p> : <div className="slot-grid">{slots.map((minutes) => <button className="button outline" name="minutes" value={minutes} type="submit" key={minutes}>{formatMinutes(minutes)}</button>)}</div>}
      <p className="muted">Al elegir un horario se genera una solicitud y se abre WhatsApp con el mensaje listo para enviar a la barbería.</p>
    </form>}
    </div>
  </section>;
}
