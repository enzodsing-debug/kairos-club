import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Scissors, Sparkles, UserRound } from "lucide-react";
import { logout, requestVerification } from "@/app/account-actions";
import { ActionForm } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { mailConfig } from "@/lib/mail";
import { requireCustomer } from "@/lib/session";
import { db } from "@/lib/db";
import { dateAtUtc, formatMinutes, localToday } from "@/lib/booking";
import { cancelBooking } from "@/app/turnos/actions";
import { DrawBanner } from "@/components/draw-banner";
import { ServiceHistory } from "@/components/service-history";
import { getPointsSnapshot } from "@/lib/points";

export const dynamic = "force-dynamic";

export default async function Club() {
  const { id, profile, email, emailVerifiedAt, demo, memberSyncState } = await requireCustomer();
  const bookings = await db.booking.findMany({ where: { userId: id }, include: { branch: true, barber: true }, orderBy: [{ localDate: "desc" }, { startMinutes: "desc" }], take: 20 });
  const serviceHistory = await db.serviceHistory.findMany({ where: { userId: id }, orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }] });
  const pointsSnapshot = await getPointsSnapshot(id);
  const branch = profile.preferredBranch?.active ? profile.preferredBranch.name : null;
  const favorite = profile.favoriteBarber?.active ? profile.favoriteBarber.name : null;
  return <section className="container page">
    <PageHeading kicker="Mi club" title={`Hola, ${profile.firstName}.`}><p>{demo ? "Cuenta de demostración" : "Bienvenido a tu espacio en Kairos Club."}</p></PageHeading>
    {!demo && <DrawBanner synced={memberSyncState === "SYNCED"} />}
    <div className="grid-two">
      <article className="membership"><div className="membership-copy"><p className="eyebrow">Tu Kairos Club</p><h2>{profile.firstName} {profile.lastName}</h2>
        {favorite && <p>Barbero favorito: {favorite}</p>}
      </div><div className="membership-points"><span>Puntos acumulados</span><strong>{pointsSnapshot.balance.toLocaleString("es-AR")}</strong><small>puntos disponibles</small></div>
      </article>
      <div className="stack">
        <Link className="action-card" href="/turnos"><CalendarDays className="accent" aria-hidden /><h2>Reservar turno</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
        <Link className="action-card" href="/sucursales"><MapPin className="accent" aria-hidden /><h2>Ver sucursales</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
        <Link className="action-card" href="/barberos"><Scissors className="accent" aria-hidden /><h2>Conocer barberos</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
        <Link className="action-card" href="/club/puntos"><Sparkles className="accent" aria-hidden /><h2>KAIROS POINTS</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
        <Link className="action-card" href="/club/perfil"><UserRound className="accent" aria-hidden /><h2>Editar perfil</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
      </div>
    </div>
    <section className="stack"><h2>Mis turnos</h2>{bookings.length === 0 && <p className="panel">Todavía no tenés reservas.</p>}
      {bookings.map((booking) => <article className="panel booking-row" key={booking.id}><div><strong>{booking.barber.name}</strong><p>{booking.branch.name} · {new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(booking.localDate)} · {formatMinutes(booking.startMinutes)}</p><p className="muted">{booking.status === "CONFIRMED" ? "Confirmado" : booking.status === "HOLD" ? "Esperando pago de la seña" : "Cancelado"}</p><p className="muted">{booking.paymentStatus === "PAID" ? "Seña abonada · saldo en el local" : booking.paymentStatus === "PENDING" ? "Seña pendiente de pago" : booking.paymentStatus === "CANCELLED" ? "Pago cancelado" : ""}</p></div>
        {booking.status !== "CANCELLED" && booking.localDate >= dateAtUtc(localToday())! && <form action={cancelBooking}><input type="hidden" name="id" value={booking.id} /><button className="button outline" type="submit">Cancelar</button></form>}
      </article>)}
    </section>
    <ServiceHistory records={serviceHistory.map((record) => ({ id: record.id, transactionNumber: record.transactionNumber, serviceName: record.serviceName, kind: record.kind, quantity: record.quantity, branchName: record.branchName, barberName: record.barberName, performedAt: record.performedAt.toISOString().slice(0, 10), performedTime: record.performedTime, paymentMethod: record.paymentMethod }))} />
    {!emailVerifiedAt && mailConfig() && <ActionForm className="panel" action={requestVerification} submit="Reenviar enlace">
      <p>Revisá tu bandeja para verificar tu email.</p><input type="hidden" name="email" value={email} />
    </ActionForm>}
    <form action={logout}><button type="submit" className="button outline">Cerrar sesión</button></form>
  </section>;
}
