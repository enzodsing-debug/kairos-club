import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { bookingEnabled } from "@/lib/booking";

export const dynamic = "force-dynamic";

export default async function LosTroncos({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const query = await searchParams;
  if (!bookingEnabled) return <section className="container page"><Link className="back-link" href="/turnos">← Volver a sucursales</Link><PageHeading kicker="Reservas" title="Próximamente"><p>La agenda online está temporalmente pausada.</p></PageHeading></section>;
  const branchSlug = ["los-troncos", "pacheco-1", "pacheco-2"].includes(query.branch ?? "") ? query.branch! : "los-troncos";
  const branch = await db.branch.findUnique({ where: { slug: branchSlug, active: true }, include: { barbers: { where: { active: true }, orderBy: { displayOrder: "asc" } } } });
  return <section className="container page"><Link className="back-link" href="/turnos">← Volver a sucursales</Link><PageHeading kicker={branch?.name ?? "Reservas"} title="Elegí tu barbero"><p>{branch?.address}</p></PageHeading>
    <div className="grid-three">{branch?.barbers.map((barber) => <Link className="panel stack barber-choice" href={`/turnos/los-troncos/${barber.id}?branch=${branchSlug}`} key={barber.id}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Fotos propias del equipo. */}
      {barber.photoUrl && <img className="catalog-photo" src={barber.photoUrl} alt={`Foto de ${barber.name}`} />}
      <h2>{barber.name}</h2><span className="button">Ver horarios</span>
    </Link>)}</div>
    {!branch && <p className="panel">La agenda de esta sucursal todavía no está disponible.</p>}
  </section>;
}
