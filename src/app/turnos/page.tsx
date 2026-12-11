import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { db } from "@/lib/db";
import { bookingEnabled } from "@/lib/booking";

export const dynamic = "force-dynamic";

const bookingBranches = new Set(["los-troncos", "pacheco-1", "pacheco-2"]);

export default async function Turnos() {
  const branches = await db.branch.findMany({
    where: { active: true },
    include: { barbers: { where: { active: true }, orderBy: { displayOrder: "asc" } } },
    orderBy: { displayOrder: "asc" }
  });
  return <section className="container page"><ScrollReveal glitch><PageHeading kicker="Reservas" title={bookingEnabled ? "Elegí tu sucursal" : "Próximamente"}><p>{bookingEnabled ? "Agenda especial: 24 y 31 de diciembre, de 07:00 a 22:00." : "La agenda online está temporalmente pausada. Volverá a estar disponible próximamente."}</p></PageHeading></ScrollReveal>
    <div className="grid-three">{branches.map((branch, index) => <ScrollReveal className="scroll-reveal-shell" delay={index * 120} glitch={index === 0} key={branch.id}><article className="panel stack turnos-branch-card">
      <h2>{branch.name}</h2><p>{branch.address}</p>
      {branch.barbers.length > 0 && <div className="turnos-barbers" aria-label={`Barberos de ${branch.name}`}>
        {branch.barbers.map((barber) => <div className="turnos-barber" key={barber.id}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Fotos propias del equipo. */}
          {barber.photoUrl && <img src={barber.photoUrl} alt={`Foto de ${barber.name}`} loading="lazy" />}
          <span>{barber.name}</span>
        </div>)}
      </div>}
      {bookingEnabled && bookingBranches.has(branch.slug) ? <Link className="button" href={branch.slug === "los-troncos" ? "/turnos/los-troncos" : `/turnos/los-troncos?branch=${branch.slug}`}>Elegir barbero</Link> : <p className="muted">Próximamente</p>}
    </article></ScrollReveal>)}</div>
  </section>;
}
