/* eslint-disable @next/next/no-img-element -- External media is configured by administrators. */
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { db } from "@/lib/db";
import { displayBarberName, isBarberVisibleAtBranch, isFeaturedBarber } from "@/lib/barbers";

export const dynamic = "force-dynamic";

export default async function Barbers() {
  const allBarbers = await db.barber.findMany({
    where: { active: true, branch: { active: true } },
    include: { branch: { select: { id: true, name: true, slug: true, displayOrder: true } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }]
  });
  const barbers = allBarbers.filter((barber) => isBarberVisibleAtBranch(barber, barber.branch.slug));
  const featuredBarbers = Array.from(new Map(
    barbers
      .filter(isFeaturedBarber)
      .map((barber) => [barber.name.trim().toLowerCase(), barber])
  ).values()).sort((a, b) => a.displayOrder - b.displayOrder);

  const regularBarbers = barbers.filter((barber) => !isFeaturedBarber(barber));
  const branchOrder = ["kairos los troncos", "kairos pacheco 1", "kairos pacheco 2"];
  const branchRank = (name: string) => {
    const index = branchOrder.indexOf(name.trim().toLowerCase());
    return index === -1 ? branchOrder.length : index;
  };
  const branchGroups = regularBarbers.reduce<{ id: string; name: string; displayOrder: number; barbers: typeof regularBarbers }[]>((groups, barber) => {
    const current = groups.find((group) => group.id === barber.branch.id);
    if (current) current.barbers.push(barber);
    else groups.push({ id: barber.branch.id, name: barber.branch.name, displayOrder: barber.branch.displayOrder, barbers: [barber] });
    return groups;
  }, []).sort((a, b) => branchRank(a.name) - branchRank(b.name) || a.displayOrder - b.displayOrder);

  const renderBarber = (barber: (typeof barbers)[number], index: number, featured = false) => {
    const name = displayBarberName(barber);
    return <ScrollReveal className="scroll-reveal-shell" delay={index * 110} glitch={featured || index === 0} key={barber.id}><article className={"panel stack " + (featured ? "featured-barber-card" : "")}>
      {barber.photoUrl && <img className="catalog-photo" src={barber.photoUrl} alt={`Retrato de ${name}`} loading="lazy" referrerPolicy="no-referrer" />}
      <h3>{name}</h3>
      {barber.bio && <p>{barber.bio}</p>}
      {barber.specialties.length > 0 && <p className="muted">Especialidades: {barber.specialties.join(", ")}</p>}
      {barber.portfolioUrls.length > 0 && <div className="barber-portfolio" aria-label={`Trabajos de ${name}`}>
        {barber.portfolioUrls.map((url, portfolioIndex) => <img key={url} src={url} alt={`Trabajo ${portfolioIndex + 1} de ${name}`} loading="lazy" referrerPolicy="no-referrer" />)}
      </div>}
    </article></ScrollReveal>;
  };

  return <section className="container page">
    <ScrollReveal glitch><PageHeading kicker="Kairos Barbería" title="Nuestros barberos">
      <p>Conocé al equipo y elegí a tu profesional favorito desde tu perfil.</p>
    </PageHeading></ScrollReveal>
    {barbers.length === 0 && <p className="panel">Los perfiles de los barberos estarán disponibles próximamente.</p>}
    {featuredBarbers.length > 0 && <ScrollReveal className="scroll-reveal-shell" glitch><section className="catalog-group featured-barber-group">
      <h2>The Boss</h2>
      <div className="featured-barber-grid">{featuredBarbers.map((barber, index) => renderBarber(barber, index, true))}</div>
    </section></ScrollReveal>}
    {branchGroups.map((group, groupIndex) => <ScrollReveal className="scroll-reveal-shell" delay={(groupIndex + 1) * 120} glitch={groupIndex === 0} key={group.id}><section className="catalog-group">
      <h2>{group.name}</h2>
      <div className="grid-three">{group.barbers.map((barber, barberIndex) => renderBarber(barber, barberIndex))}</div>
    </section></ScrollReveal>)}
  </section>;
}
