import Link from "next/link";
import { ActionForm, Check, Field } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { dateAtUtc, formatMinutes, localToday } from "@/lib/booking";
import { requireAdmin } from "@/lib/session";
import {
  reservationCampaignDates,
  reservationDefaults,
  summarizeReservationCapacity,
  formatReservationWindow
} from "@/lib/reservation-campaign";
import { retryBookings, saveReservationCampaign } from "./actions";

export const dynamic = "force-dynamic";

function pesos(minor: number | null | undefined, fallback = "") {
  return minor === null || minor === undefined ? fallback : String(Math.round(minor / 100));
}

export default async function AdminBookings() {
  await requireAdmin();
  const [bookings, campaigns] = await Promise.all([
    db.booking.findMany({
      where: { localDate: { gte: dateAtUtc(localToday())! } },
      include: { barber: true, branch: true, user: { include: { profile: true } }, campaign: true, service: true },
      orderBy: [{ localDate: "asc" }, { startMinutes: "asc" }], take: 200
    }),
    db.bookingCampaign.findMany({ where: { slug: { in: reservationCampaignDates.map((date) => `corte-${date}`) } }, include: { rules: true } })
  ]);
  const capacity = summarizeReservationCapacity();
  const campaignFor = (date: string) => campaigns.find((campaign) => campaign.slug === `corte-${date}`);
  return <section className="container page admin">
    <PageHeading kicker="Administración" title="Agenda inteligente de turnos">
      <p>Configurá campañas, cupos, reglas y valores del checkout de Mercado Pago.</p>
    </PageHeading>
    <Link href="/admin">← Volver al panel</Link>
    <article className="panel">
      <h2>Capacidad prevista</h2>
      <p>{capacity.reservable} turnos reservables por fecha y {capacity.walkIn} cupos protegidos para atención espontánea.</p>
      <div className="grid-cards">
        {capacity.byBranch.map((branch) => <div className="panel" key={branch.branchName}>
          <strong>{branch.branchName}</strong>
          <p>{branch.reservable} reservables · {branch.walkIn} protegidos</p>
        </div>)}
      </div>
      <p className="muted">Ventana base: {formatReservationWindow(reservationDefaults.startMinutes, reservationDefaults.endMinutes)} · Retención sugerida: {reservationDefaults.retentionMinutes} minutos · Fechas: 24/12/2026 y 31/12/2026.</p>
    </article>
    <div className="stack">
      {reservationCampaignDates.map((date) => {
        const campaign = campaignFor(date);
        return <article className="panel" key={date}>
          <h2>Campaña del {date.split("-").reverse().join("/")}</h2>
          <p className="muted">Servicio: Corte · Precio base $20.000 + adicional de reserva $5.000 · seña del 50%: $12.500.</p>
          <ActionForm action={saveReservationCampaign} submit="Guardar configuración">
            <input type="hidden" name="date" value={date} />
            <div className="grid-cards">
              <Field label="Precio base (ARS)" name="basePrice" type="number" min="1" defaultValue={pesos(campaign?.basePriceMinor, "20000")} />
              <Field label="Adicional por reserva (ARS)" name="reservationFee" type="number" min="0" defaultValue={pesos(campaign?.reservationFeeMinor, pesos(reservationDefaults.reservationFeeMinor))} />
              <Field label="Seña (ARS)" name="deposit" type="number" min="1" defaultValue={pesos(campaign?.depositMinor, pesos(reservationDefaults.depositMinor))} />
              <Field label="Inicio (minutos desde 00:00)" name="startMinutes" type="number" min="0" max="1439" defaultValue={String(campaign?.startMinutes ?? reservationDefaults.startMinutes)} />
              <Field label="Fin (minutos desde 00:00)" name="endMinutes" type="number" min="1" max="1440" defaultValue={String(campaign?.endMinutes ?? reservationDefaults.endMinutes)} />
              <Field label="Retención de reserva (minutos)" name="retentionMinutes" type="number" min="1" max="60" defaultValue={String(campaign?.retentionMinutes ?? reservationDefaults.retentionMinutes)} />
            </div>
            <Check name="publicEnabled" defaultChecked={campaign?.publicEnabled ?? false}>Publicación pública (se habilita solo con credenciales y webhook verificados)</Check>
          </ActionForm>
          <p className="muted">Estado actual: {campaign?.publicEnabled ? "Publicada" : "No publicada"} · {campaign ? `${campaign.rules.length} reglas guardadas` : "Usa la configuración base de los barberos"}</p>
        </article>;
      })}
    </div>
    <h2>Turnos recibidos</h2>
    <form action={retryBookings}><button className="button outline" type="submit">Reintentar sincronizaciones pendientes</button></form>
    {bookings.length === 0 && <p className="panel">Todavía no hay turnos próximos.</p>}
    {bookings.map((booking) => <article className="panel booking-row" key={booking.id}><div>
      <strong>{booking.user.profile?.firstName} {booking.user.profile?.lastName}</strong>
      <p>{booking.branch.name} · {booking.barber.name} · {booking.service?.name ?? "Servicio pendiente"}</p>
      <p>{booking.localDate.toISOString().slice(0, 10)} · {formatMinutes(booking.startMinutes)} · {booking.status === "CONFIRMED" ? "Confirmado" : "Cancelado"}</p>
      <p className="muted">{booking.user.email} · {booking.user.profile?.phone ?? "Sin teléfono"}</p>
      <p className="muted">Modo: {booking.assignmentMode === "AUTO" ? "Asignación automática" : "Barbero elegido"} · Pago: {booking.paymentStatus} · Kairos Caja: {booking.syncState === "SYNCED" ? "Sincronizado" : "Pendiente"}</p>
    </div></article>)}
  </section>;
}
