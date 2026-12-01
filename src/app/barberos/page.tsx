/* eslint-disable @next/next/no-img-element -- External media is configured by administrators. */
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Barbers() {
  const barbers = await db.barber.findMany({
    where: { active: true, branch: { active: true } },
    include: { branch: { select: { name: true } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }]
  });
  return <section className="container page">
    <PageHeading kicker="Kairos Barbería" title="Nuestros barberos">
      <p>Conocé al equipo y elegí a tu profesional favorito desde tu perfil.</p>
    </PageHeading>
    {barbers.length === 0 && <p className="panel">Los perfiles de los barberos estarán disponibles próximamente.</p>}
    <div className="grid-three">{barbers.map((barber) => <article className="panel stack" key={barber.id}>
      {barber.photoUrl && <img className="catalog-photo" src={barber.photoUrl} alt={`Retrato de ${barber.name}`} loading="lazy" referrerPolicy="no-referrer" />}
      <p className="eyebrow">{barber.branch.name}</p><h2>{barber.name}</h2>
      {barber.bio && <p>{barber.bio}</p>}
      {barber.specialties.length > 0 && <p className="muted">Especialidades: {barber.specialties.join(", ")}</p>}
      {barber.portfolioUrls.length > 0 && <div className="barber-portfolio" aria-label={`Trabajos de ${barber.name}`}>
        {barber.portfolioUrls.map((url, index) => <img key={url} src={url} alt={`Trabajo ${index + 1} de ${barber.name}`} loading="lazy" referrerPolicy="no-referrer" />)}
      </div>}
    </article>)}</div>
  </section>;
}
