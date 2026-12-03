import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, dateAtUtc, formatMinutes, openingWindow } from "@/lib/booking";
import { reserve } from "@/app/turnos/actions";

export const dynamic = "force-dynamic";

export default async function Calendar({ params, searchParams }: { params: Promise<{ barberId: string }>; searchParams: Promise<{ branch?: string; fecha?: string; error?: string }> }) {
  const { barberId } = await params;
  const query = await searchParams;
  if (!bookingEnabled) return <section className="container page"><Link className="back-link" href="/turnos">← Volver a sucursales</Link><PageHeading kicker="Reservas" title="Próximamente"><p>La agenda online está temporalmente pausada.</p></PageHeading></section>;
  const branchSlug = ["los-troncos", "pacheco-1", "pacheco-2"].includes(query.branch ?? "") ? query.branch! : "los-troncos";
  const barber = await db.barber.findFirst({ where: { id: barberId, active: true, branch: { slug: branchSlug, active: true } }, include: { branch: true } });
  if (!barber) notFound();
  const dates = bookingDates();
  const date = dates.includes(query.fecha ?? "") ? query.fecha! : dates[0];
  const occupied = await db.booking.findMany({ where: { barberId, localDate: dateAtUtc(date)!, status: "CONFIRMED" }, select: { startMinutes: true } });
  const slots = availableSlots(date, occupied.map((booking) => booking.startMinutes));
  return <section className="container page"><PageHeading kicker={barber.branch.name} title={`Turno con ${barber.name}`}><p>Elegí un día y horario. Cada turno dura 30 minutos.</p></PageHeading>
    <Link href={`/turnos/los-troncos?branch=${branchSlug}`}>← Cambiar barbero</Link>
    <div className="stack panel"><h2>Elegí el día</h2><div className="date-grid">{dates.map((item) => <Link className={`date-chip ${item === date ? "selected" : ""}`} href={`/turnos/los-troncos/${barberId}?branch=${branchSlug}&fecha=${item}`} key={item}>
      {new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(dateAtUtc(item)!)}
    </Link>)}</div>
    {query.error && <p role="alert">Ese horario ya no está disponible. Elegí otro.</p>}
    <h2>Horarios disponibles</h2>
    {!openingWindow(date) ? <p>Domingos cerrado.</p> : slots.length === 0 ? <p>No quedan horarios disponibles este día.</p> : <div className="slot-grid">{slots.map((minutes) => <form action={reserve} key={minutes}>
      <input type="hidden" name="branchSlug" value={branchSlug} /><input type="hidden" name="barberId" value={barberId} /><input type="hidden" name="date" value={date} /><input type="hidden" name="minutes" value={minutes} />
      <button className="button outline" type="submit">{formatMinutes(minutes)}</button>
    </form>)}</div>}
    <p className="muted">Para confirmar, iniciá sesión o registrate gratis. Tu turno se guardará en Kairos Club.</p></div>
  </section>;
}
