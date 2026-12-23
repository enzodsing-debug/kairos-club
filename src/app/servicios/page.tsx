import Link from "next/link";
import { ArrowUpRight, Scissors } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { publicCatalog } from "@/lib/catalog";
import { getPointsConfiguration, findPointRuleForService } from "@/lib/points";
import { formatArsMinor } from "@/lib/service-catalog";

export const dynamic = "force-dynamic";

export default async function Services() {
  const [categories, points] = await Promise.all([publicCatalog(), getPointsConfiguration()]);
  const santiRule = findPointRuleForService("Corte Santi Kairos", points.rules);
  return <section className="container page">
    <ScrollReveal glitch><PageHeading kicker="Kairos Barbería" title="Servicios"><p>Conocé todos nuestros servicios con precios fijos y transparentes.</p></PageHeading></ScrollReveal>
    {categories.length === 0 && <p className="panel">Todavía no hay servicios publicados.</p>}
    {categories.map((category, categoryIndex) => <ScrollReveal className="scroll-reveal-shell" delay={categoryIndex * 120} glitch={categoryIndex === 0} key={category.id}><section className="catalog-group">
      <h2>{category.name}</h2>
      <div className="grid-three">
        {category.name.toLowerCase() === "cabello" && <article className="action-card santi-service-highlight">
          <Scissors size={20} className="accent" aria-hidden /><div>
            <h3>Corte Santi Kairos</h3>
            <p className="service-price-fixed">$30.000</p>
            {santiRule && <p className="service-points"><span>{santiRule.points} puntos por servicio</span></p>}
          </div><ArrowUpRight size={17} className="card-arrow" aria-hidden />
        </article>}
        {category.services.map((service, serviceIndex) => <ScrollReveal className="scroll-reveal-shell" delay={serviceIndex * 110} key={service.id}><Link href={`/servicios/${service.slug}`} className="action-card">
          <Scissors size={20} className="accent" aria-hidden /><div>
            <h3>{service.name}</h3>
            {(() => {
              const prices = service.branches.map((branch) => branch.priceMinor).filter((price): price is number => price !== null);
              const uniquePrices = [...new Set(prices)].sort((a, b) => a - b);
              const localPrice = uniquePrices[0] ?? null;
              const priceLabel = localPrice === null ? "Consultar precio" : uniquePrices.length > 1 ? `Desde ${formatArsMinor(localPrice)} a ${formatArsMinor(uniquePrices[uniquePrices.length - 1])}` : formatArsMinor(localPrice);
              const rule = findPointRuleForService(service.name, points.rules);
              return <>
                <p className="service-price-fixed">{priceLabel}</p>
                {rule && <p className="service-points"><span>{rule.points} puntos por servicio</span></p>}
              </>;
            })()}
          </div><ArrowUpRight size={17} className="card-arrow" aria-hidden />
        </Link></ScrollReveal>)}
      </div></section></ScrollReveal>)}


  </section>;
}
