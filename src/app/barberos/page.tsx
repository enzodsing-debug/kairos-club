/* eslint-disable @next/next/no-img-element -- External media is configured by administrators. */
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { db } from "@/lib/db";
import { displayBarberName, isFeaturedBarber } from "@/lib/barbers";

export const dynamic = "force-dynamic";

export default async function Barbers() {
  const barbers = await db.barber.findMany({
    where: { active: true, branch: { active: true } },
    include: { branch: { select: { id: true, name: true, displayOrder: true } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }]
  });
  const branchGroups = barbers.reduce<{ id: string; name: string; displayOrder: number; barbers: typeof barbers }[]>((groups, barber) => {
    const current = groups.find((group) => group.id === barber.branch.id);
    if (current) current.barbers.push(barber);
    else groups.push({ id: barber.branch.id, name: barber.branch.name, displayOrder: barber.branch.displayOrder, barbers: [barber] });
    return groups;
  }, []).sort((a, b) => a.displayOrder - b.displayOrder);
  return <section className="container page">
    <ScrollReveal glitch><PageHeading kicker="Kairos Barbería" title="Nuestros barberos">
      <p>Conocé al equipo y elegí a tu profesional favorito desde tu perfil.</p>
    </PageHeading></ScrollReveal>
    {barbers.length === 0 && <p className="panel">Los perfiles de los barberos estarán disponibles próximamente.</p>}
    {branchGroups.map((group, groupIndex) => <ScrollReveal className="scroll-reveal-shell" delay={groupIndex * 120} glitch={groupIndex === 0} key={group.id}><section className="catalog-group">
      <h2>{group.name}</h2>
      <div className="grid-three">{group.barbers.map((barber, barberIndex) => {
        const name = displayBarberName(barber);
        return <ScrollReveal className="scroll-reveal-shell" delay={barberIndex * 110} glitch={barberIndex === 0} key={barber.id}><article className={"panel stack " + (isFeaturedBarber(barber) ? "featured-barber-card" : "")}>
          {isFeaturedBarber(barber) && <span className="featured-barber-badge">Dueño</span>}
          {barber.photoUrl && <img className="catalog-photo" src={barber.photoUrl} alt={`Retrato de ${name}`} loading="lazy" referrerPolicy="no-referrer" />}
          <h3>{name}</h3>
          {barber.bio && <p>{barber.bio}</p>}
          {barber.specialties.length > 0 && <p className="muted">Especialidades: {barber.specialties.join(", ")}</p>}
          {barber.portfolioUrls.length > 0 && <div className="barber-portfolio" aria-label={`Trabajos de ${name}`}>
            {barber.portfolioUrls.map((url, index) => <img key={url} src={url} alt={`Trabajo ${index + 1} de ${name}`} loading="lazy" referrerPolicy="no-referrer" />)}
          </div>}
        </article></ScrollReveal>;
      })}</div>
    </section></ScrollReveal>)}
  </section>;
}
