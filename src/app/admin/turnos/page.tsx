import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { dateAtUtc, formatMinutes, localToday } from "@/lib/booking";
import { requireAdmin } from "@/lib/session";
import { retryBookings } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminBookings() {
  await requireAdmin();
  const bookings = await db.booking.findMany({
    where: { localDate: { gte: dateAtUtc(localToday())! } },
    include: { barber: true, branch: true, user: { include: { profile: true } } },
    orderBy: [{ localDate: "asc" }, { startMinutes: "asc" }], take: 200
  });
  return <section className="container page admin"><PageHeading kicker="Administración" title="Agenda de turnos"><p>Reservas recibidas en Kairos Club.</p></PageHeading>
    <Link href="/admin">← Volver al panel</Link><form action={retryBookings}><button className="button outline" type="submit">Reintentar turnos y socios pendientes</button></form>
    {bookings.length === 0 && <p className="panel">Todavía no hay turnos próximos.</p>}
    {bookings.map((booking) => <article className="panel booking-row" key={booking.id}><div>
      <strong>{booking.user.profile?.firstName} {booking.user.profile?.lastName}</strong>
      <p>{booking.branch.name} · {booking.barber.name}</p>
      <p>{booking.localDate.toISOString().slice(0, 10)} · {formatMinutes(booking.startMinutes)} · {booking.status === "CONFIRMED" ? "Confirmado" : "Cancelado"}</p>
      <p className="muted">{booking.user.email} · {booking.user.profile?.phone ?? "Sin teléfono"}</p>
      <p className="muted">Kairos Caja: {booking.syncState === "SYNCED" ? "Sincronizado" : "Pendiente"}</p>
    </div></article>)}
  </section>;
}
