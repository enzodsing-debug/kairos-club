import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { bookingEnabled } from "@/lib/booking";
import { displayBarberName } from "@/lib/barbers";

export const dynamic = "force-dynamic";

const bookingBranches = new Set(["los-troncos", "pacheco-1", "pacheco-2"]);

export default async function Turnos() {
  const branches = await db.branch.findMany({
    where: { active: true },
    include: { barbers: { where: { active: true }, orderBy: { displayOrder: "asc" } } },
    orderBy: { displayOrder: "asc" }
  });
  return <section className="container page"><PageHeading kicker="Reservas" title={bookingEnabled ? "Elegí tu sucursal" : "Próximamente"}><p>{bookingEnabled ? "Elegí la sucursal, el barbero, el día y el horario que prefieras." : "La agenda online está temporalmente pausada. Volverá a estar disponible próximamente."}</p></PageHeading>
    <div className="grid-three">{branches.map((branch) => <article className="panel stack turnos-branch-card" key={branch.id}>
      <h2>{branch.name}</h2><p>{branch.address}</p>
      {branch.barbers.length > 0 && <div className="turnos-barbers" aria-label={`Barberos de ${branch.name}`}>
        {branch.barbers.map((barber) => <div className="turnos-barber" key={barber.id}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Fotos propias del equipo. */}
          {barber.photoUrl && <img src={barber.photoUrl} alt={`Foto de ${barber.name}`} loading="lazy" />}
          <span>{displayBarberName(barber)}</span>
        </div>)}
      </div>}
      {bookingEnabled && bookingBranches.has(branch.slug) ? <Link className="button" href={branch.slug === "los-troncos" ? "/turnos/los-troncos" : `/turnos/los-troncos?branch=${branch.slug}`}>Elegir barbero</Link> : <p className="muted">Próximamente</p>}
    </article>)}</div>
  </section>;
}
