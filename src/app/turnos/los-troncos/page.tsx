import Link from "next/link";
import { Shuffle } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { db } from "@/lib/db";
import { bookingEnabled } from "@/lib/booking";
import { isBarberVisibleAtBranch, isFeaturedBarber } from "@/lib/barbers";

export const dynamic = "force-dynamic";

export default async function LosTroncos({ searchParams }: { searchParams: Promise<{ branch?: string }> }) {
  const query = await searchParams;
  if (!bookingEnabled) return <section className="container page"><Link className="back-link" href="/turnos">← Volver a sucursales</Link><PageHeading kicker="Reservas" title="Próximamente"><p>La agenda online está temporalmente pausada.</p></PageHeading></section>;

  const branchSlug = ["los-troncos", "pacheco-1", "pacheco-2"].includes(query.branch ?? "") ? query.branch! : "los-troncos";
  const branchData = await db.branch.findUnique({
    where: { slug: branchSlug, active: true },
    include: { barbers: { where: { active: true }, orderBy: { displayOrder: "asc" } } }
  });
  const branch = branchData
    ? { ...branchData, barbers: branchData.barbers.filter((barber) => isBarberVisibleAtBranch(barber, branchData.slug)) }
    : null;

  return <section className="container page">
    <Link className="back-link" href="/turnos">← Volver a sucursales</Link>
    <PageHeading kicker={branch?.name ?? "Reservas"} title="Elegí tu barbero"><p>{branch?.address}</p></PageHeading>
    {branch ? <div className="grid-three">
      <ScrollReveal className="scroll-reveal-shell" glitch>
        <Link className="panel stack barber-choice any-barber-choice" href={`/turnos/los-troncos/cualquiera?branch=${branchSlug}`}>
          <div className="any-barber-mark"><Shuffle size={42} className="accent" aria-hidden="true" /></div>
          <h2>Cualquier barbero</h2>
          <p>Te asignamos al profesional con menos turnos dentro de esta sucursal.</p>
          <span className="button">Elegir cualquiera</span>
        </Link>
      </ScrollReveal>
      {branch.barbers.map((barber, index) => {
        const featured = isFeaturedBarber(barber);
        return (
          <ScrollReveal className="scroll-reveal-shell" delay={(index + 1) * 110} key={barber.id}>
            <Link
              className={"panel stack barber-choice " + (featured ? "featured-barber-choice" : "")}
              href={`/turnos/los-troncos/${barber.id}?branch=${branchSlug}`}
            >
              {barber.photoUrl ? <img className="catalog-photo" src={barber.photoUrl} alt={`Foto de ${barber.name}`} /> : null}
              <h2>{barber.name}</h2>
              <span className="button">Ver horarios</span>
            </Link>
          </ScrollReveal>
        );
      })}
    </div> : <p className="panel">La agenda de esta sucursal todavía no está disponible.</p>}
  </section>;
}
