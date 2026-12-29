import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Scissors, UserRound } from "lucide-react";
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

export const dynamic = "force-dynamic";

export default async function Club() {
  const { id, createdAt, profile, email, emailVerifiedAt, demo, memberSyncState } = await requireCustomer();
  const [bookings, serviceHistory, pointsSummary, memberPosition] = await Promise.all([
    db.booking.findMany({ where: { userId: id }, include: { branch: true, barber: true }, orderBy: [{ localDate: "desc" }, { startMinutes: "desc" }], take: 20 }),
    db.serviceHistory.findMany({ where: { userId: id }, include: { pointsLedger: { select: { pointsDelta: true } } }, orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }] }),
    db.pointsLedger.aggregate({ where: { userId: id }, _sum: { pointsDelta: true } }),
    db.user.count({ where: { role: "CUSTOMER", createdAt: { lte: createdAt } } })
  ]);
  const points = Math.max(0, pointsSummary._sum.pointsDelta ?? 0);
  const memberNumber = String(memberPosition).padStart(5, "0");
  return <section className="container page">
    <PageHeading kicker="Mi club" title={`Hola, ${profile.firstName}.`}><p>{demo ? "Cuenta de demostración" : "Bienvenido a tu espacio en Kairos Club."}</p></PageHeading>
    {!demo && <DrawBanner synced={memberSyncState === "SYNCED"} />}
    <div className="grid-two club-dashboard">
      <article className="membership">
        <div className="membership-copy">
          <p className="eyebrow">Tu Kairos Club</p>
          <h2><span>{profile.firstName}</span><span>{profile.lastName}</span></h2>
          <p className="membership-number">Socio N° {memberNumber}</p>
        </div>
        <div className="membership-points">
          <span>Tus puntos</span>
          <strong>{points.toLocaleString("es-AR")}</strong>
          <small>puntos disponibles</small>
          <Link className="membership-action" href="#historial-servicios">Mis servicios</Link>
        </div>
      </article>
      <div className="stack">
        <Link className="action-card" href="/turnos"><CalendarDays className="accent" aria-hidden /><h2>Reservar turno</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
        <Link className="action-card" href="/sucursales"><MapPin className="accent" aria-hidden /><h2>Ver sucursales</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
        <Link className="action-card" href="/barberos"><Scissors className="accent" aria-hidden /><h2>Conocer barberos</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
        <Link className="action-card" href="/club/perfil"><UserRound className="accent" aria-hidden /><h2>Editar perfil</h2><ArrowUpRight className="card-arrow" aria-hidden /></Link>
      </div>
    </div>
    <section className="stack"><h2>Mis turnos</h2>{bookings.length === 0 && <p className="panel">Todavía no tenés reservas.</p>}
      {bookings.map((booking) => <article className="panel booking-row" key={booking.id}><div><strong>{booking.barber.name}</strong><p>{booking.branch.name} · {booking.serviceName ?? "Servicio seleccionado"} · {new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(booking.localDate)} · {formatMinutes(booking.startMinutes)}</p><p className="muted">{booking.status === "CONFIRMED" ? "Confirmado" : booking.status === "PENDING_PAYMENT" ? "Esperando comprobante" : "Cancelado"}</p></div>
        {(booking.status === "CONFIRMED" || booking.status === "PENDING_PAYMENT") && booking.localDate >= dateAtUtc(localToday())! && <form action={cancelBooking}><input type="hidden" name="id" value={booking.id} /><button className="button outline" type="submit">Cancelar</button></form>}
      </article>)}
    </section>
    <ServiceHistory records={serviceHistory.map((record) => ({ id: record.id, transactionNumber: record.transactionNumber, serviceName: record.serviceName, kind: record.kind, quantity: record.quantity, branchName: record.branchName, barberName: record.barberName, performedAt: record.performedAt.toISOString().slice(0, 10), performedTime: record.performedTime, paymentMethod: record.paymentMethod, pointsEarned: record.pointsLedger?.pointsDelta ?? null }))} />
    {!emailVerifiedAt && mailConfig() && <ActionForm className="panel" action={requestVerification} submit="Reenviar enlace">
      <p>Revisá tu bandeja para verificar tu email.</p><input type="hidden" name="email" value={email} />
    </ActionForm>}
    <form action={logout}><button type="submit" className="button outline">Cerrar sesión</button></form>
  </section>;
}
