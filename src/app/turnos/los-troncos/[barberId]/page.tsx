import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { availableSlots, bookingDates, bookingEnabled, bookingEndMinutesForBarber, bookingSlotMinutesForBarber, dateAtUtc, formatMinutes, openingWindow } from "@/lib/booking";
import { reserve } from "@/app/turnos/actions";
import { findPointRuleForService, getPointsConfiguration } from "@/lib/points";
import { effectiveServicePriceMinor, formatArsMinor } from "@/lib/service-catalog";
import { effectiveBarberServicePriceMinor, isBarberVisibleAtBranch } from "@/lib/barbers";
import { BookingRealtimeRefresh } from "@/components/booking-realtime-refresh";

export const dynamic = "force-dynamic";

type BookingService = {
  serviceId: string;
  branchId: string;
  priceMinor: number | null;
  service: { name: string; category: { name: string } };
};

export default async function Calendar({ params, searchParams }: { params: Promise<{ barberId: string }>; searchParams: Promise<{ branch?: string; fecha?: string; servicio?: string; error?: string }> }) {
  const { barberId } = await params;
  const query = await searchParams;
  if (!bookingEnabled) return <section className="container page"><Link className="back-link" href="/turnos">← Volver a sucursales</Link><PageHeading kicker="Reservas" title="Próximamente"><p>La agenda online está temporalmente pausada.</p></PageHeading></section>;

  const branchSlug = ["los-troncos", "pacheco-1", "pacheco-2"].includes(query.branch ?? "") ? query.branch! : "los-troncos";
  const branchData = await db.branch.findUnique({
    where: { slug: branchSlug, active: true },
    include: { barbers: { where: { active: true }, orderBy: { displayOrder: "asc" } } }
  });
  if (!branchData) notFound();
  const branch = {
    ...branchData,
    barbers: branchData.barbers.filter((item) => isBarberVisibleAtBranch(item, branchData.slug))
  };

  const anyBarber = barberId === "cualquiera";
  const barber = anyBarber ? null : branch.barbers.find((item) => item.id === barberId);
  if (!anyBarber && !barber) notFound();

  const [serviceRows, points] = await Promise.all([
    db.branchService.findMany({
      where: { branchId: branch.id, active: true, priceMinor: { not: null }, service: { active: true } },
      include: { service: { include: { category: true } } },
      orderBy: { service: { displayOrder: "asc" } }
    }),
    getPointsConfiguration()
  ]) as [BookingService[], Awaited<ReturnType<typeof getPointsConfiguration>>];
  const services = serviceRows.map((item) => ({
    ...item,
    priceMinor: effectiveBarberServicePriceMinor(item.service.name, effectiveServicePriceMinor(item.service.name, item.priceMinor, branch.slug), barber ?? null)
  }));

  const dates = bookingDates();
  const date = dates.includes(query.fecha ?? "") ? query.fecha! : dates[0] ?? "";
  const selectedService = services.find((item) => item.serviceId === query.servicio)
    ?? services.find((item) => item.service.category.name.trim().toLocaleLowerCase("es") === "cabello")
    ?? services[0];

  const occupiedByBarber = new Map<string, Set<number>>();
  if (date && branch.barbers.length > 0) {
    const occupied = await db.booking.findMany({
      where: {
        barberId: { in: branch.barbers.map((item) => item.id) },
        localDate: dateAtUtc(date)!,
        OR: [{ status: "CONFIRMED" }, { status: "PENDING_PAYMENT", expiresAt: { gt: new Date() } }]
      },
      select: { barberId: true, startMinutes: true }
    });
    for (const item of occupied) {
      const slots = occupiedByBarber.get(item.barberId) ?? new Set<number>();
      slots.add(item.startMinutes);
      occupiedByBarber.set(item.barberId, slots);
    }
  }

  const slots = date
    ? anyBarber
      ? [...new Set(branch.barbers.flatMap((item) => availableSlots(date, [], new Date(), bookingSlotMinutesForBarber(item), bookingEndMinutesForBarber(item))))].sort((left, right) => left - right)
      : availableSlots(date, [], new Date(), bookingSlotMinutesForBarber(barber!), bookingEndMinutesForBarber(barber!))
    : [];
  const isSlotUnavailable = (minutes: number) => {
    if (!anyBarber) return (occupiedByBarber.get(barber!.id) ?? new Set<number>()).has(minutes);
    const eligibleBarbers = branch.barbers.filter((item) =>
      availableSlots(date, [], new Date(), bookingSlotMinutesForBarber(item), bookingEndMinutesForBarber(item)).includes(minutes)
    );
    return eligibleBarbers.length === 0 || eligibleBarbers.every((item) =>
      (occupiedByBarber.get(item.id) ?? new Set<number>()).has(minutes)
    );
  };
  const slotDescription = anyBarber
    ? "Los horarios se asignan según la disponibilidad de cada barbero."
    : `Cada turno dura ${bookingSlotMinutesForBarber(barber!)} minutos.`;
  const agendaHours = anyBarber || bookingEndMinutesForBarber(barber) === 1_320 ? "07:00 a 22:00" : "07:00 a 10:00";

  const groups = new Map<string, BookingService[]>();
  for (const item of services) {
    const group = groups.get(item.service.category.name) ?? [];
    group.push(item);
    groups.set(item.service.category.name, group);
  }
  const categoryPriority = (category: string) => {
    const normalized = category.trim().toLocaleLowerCase("es");
    if (normalized === "cabello") return 0;
    if (normalized === "barba") return 1;
    if (normalized === "colores" || normalized === "color") return 2;
    if (normalized === "combos" || normalized === "combo") return 3;
    return 4;
  };
  const orderedGroups = [...groups.entries()].sort(([left], [right]) =>
    categoryPriority(left) - categoryPriority(right) || left.localeCompare(right, "es")
  );

  return <section className="container page"><BookingRealtimeRefresh />
    <PageHeading kicker={branch.name} title={`Turno con ${barber?.name ?? "cualquier barbero"}`}><p>Agenda especial: 24 y 31 de diciembre, de {agendaHours}. {slotDescription}</p></PageHeading>
    <Link className="back-link" href={`/turnos/los-troncos?branch=${branchSlug}`}>← Cambiar barbero</Link>
    <div className="stack panel">
      <h2>Elegí el servicio</h2>
      {!services.length ? <p>No hay servicios habilitados para reservar en esta sucursal.</p> : <form action={reserve} className="stack">
        <input type="hidden" name="branchSlug" value={branchSlug} /><input type="hidden" name="barberId" value={barberId} /><input type="hidden" name="date" value={date} />
        <section className="booking-service-groups" aria-label="Servicios disponibles">
          {orderedGroups.map(([category, items]) => <div className="booking-service-group" key={category}>
            <h3>{category}</h3>
            <div className="grid-three booking-services">
              {items.map((item) => {
                const total = item.priceMinor;
                const rule = findPointRuleForService(item.service.name, points.rules, "SERVICE", barber);
                return <label className="panel booking-service-option" key={item.serviceId}>
                  <input type="radio" name="serviceId" value={item.serviceId} defaultChecked={item.serviceId === selectedService?.serviceId} required />
                  <span><strong>{item.service.name}</strong>
                    <span className="service-price-fixed">{total === null ? "Consultar precio" : formatArsMinor(total)}</span>
                    {rule && <span className="service-points"><span>{rule.points} puntos por servicio</span></span>}
                  </span>
                </label>;
              })}
            </div>
          </div>)}
        </section>
        <p className="muted">La seña es del 50% del precio fijo. El saldo se abona en el local.</p>
        <h2>Elegí el día</h2>
        {dates.length > 0 ? <div className="date-grid">{dates.map((item) => <Link className={`date-chip ${item === date ? "selected" : ""}`} href={`/turnos/los-troncos/${barberId}?branch=${branchSlug}&fecha=${item}${selectedService ? `&servicio=${selectedService.serviceId}` : ""}`} key={item}>
          {new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(dateAtUtc(item)!)}
        </Link>)}</div> : <p>No hay fechas de reserva habilitadas en este momento.</p>}
        {query.error && <p role="alert">{query.error === "servicio" ? "Elegí un servicio válido para reservar." : "Ese horario ya no está disponible. Elegí otro."}</p>}
        <h2>Horarios disponibles</h2>
        {!date ? <p>No hay fechas de reserva habilitadas en este momento.</p> : !openingWindow(date) ? <p>La agenda no está habilitada para este día.</p> : slots.length === 0 ? <p>No quedan horarios disponibles este día.</p> : <div className="slot-grid">{slots.map((minutes) => { const unavailable = isSlotUnavailable(minutes); return <button className={`button outline ${unavailable ? "slot-unavailable" : ""}`} name="minutes" value={minutes} type="submit" key={minutes} disabled={unavailable} title={unavailable ? "Horario reservado" : "Elegir horario"}>{formatMinutes(minutes)}</button>; })}</div>}
        <p className="muted">Al elegir un horario se genera una solicitud y se abre WhatsApp con el mensaje listo para enviar a la barbería.</p>
      </form>}
    </div>
  </section>;
}
