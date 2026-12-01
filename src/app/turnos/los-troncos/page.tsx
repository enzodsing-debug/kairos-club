import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LosTroncos() {
  const branch = await db.branch.findUnique({ where: { slug: "los-troncos", active: true }, include: { barbers: { where: { active: true }, orderBy: { displayOrder: "asc" } } } });
  return <section className="container page"><PageHeading kicker="Los Troncos" title="Elegí tu barbero"><p>{branch?.address}</p></PageHeading>
    <div className="grid-three">{branch?.barbers.map((barber) => <Link className="panel stack barber-choice" href={`/turnos/los-troncos/${barber.id}`} key={barber.id}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Fotos propias del equipo. */}
      {barber.photoUrl && <img className="catalog-photo" src={barber.photoUrl} alt={`Foto de ${barber.name}`} />}
      <h2>{barber.name}</h2><span className="button">Ver horarios</span>
    </Link>)}</div>
    {!branch && <p className="panel">La agenda de esta sucursal todavía no está disponible.</p>}
  </section>;
}
