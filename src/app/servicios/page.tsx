import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Scissors } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { publicCatalog, publicProducts } from "@/lib/catalog";
import { getPointsConfiguration, findPointRuleForService } from "@/lib/points";
import { formatArsMinor } from "@/lib/service-catalog";

export const dynamic = "force-dynamic";

export default async function Services() {
  const [categories, points] = await Promise.all([publicCatalog(), getPointsConfiguration()]);
  const productGroups = [...new Set(publicProducts.map((product) => product.group))];
  return <section className="container page">
    <ScrollReveal glitch><PageHeading kicker="Kairos Barbería" title="Servicios"><p>Conocé todos nuestros servicios con precios fijos y transparentes.</p></PageHeading></ScrollReveal>
    {categories.length === 0 && <p className="panel">Todavía no hay servicios publicados.</p>}
    {categories.map((category, categoryIndex) => <ScrollReveal className="scroll-reveal-shell" delay={categoryIndex * 120} glitch={categoryIndex === 0} key={category.id}><section className="catalog-group">
      <h2>{category.name}</h2>
      {category.name.toLowerCase() === "cabello" && <article className="panel santi-service-highlight">
        <div><span className="santi-service-kicker">Precio especial · Santi Kairos</span><h3>Corte Santi Kairos</h3><p>Disponible en las tres sucursales.</p></div>
        <div className="santi-service-price"><strong>$30.000</strong><span>20 puntos por servicio · Acumulás 20 pts</span></div>
      </article>}
      <div className="grid-three">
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
                {rule && <p className="service-points"><span>{rule.points} puntos por servicio</span><span>Acumulás {rule.points} pts</span></p>}
              </>;
            })()}
          </div><ArrowUpRight size={17} className="card-arrow" aria-hidden />
        </Link></ScrollReveal>)}
      </div></section></ScrollReveal>)}
    {productGroups.map((group, groupIndex) => <ScrollReveal className="scroll-reveal-shell" delay={groupIndex * 120} key={group}><section className="catalog-group product-catalog-group">
      <h2>{group}</h2>
      <div className="grid-three product-grid">
        {publicProducts.filter((product) => product.group === group).map((product, productIndex) => <ScrollReveal className="scroll-reveal-shell" delay={productIndex * 100} key={product.slug}>
          <article className="action-card product-card">
            <div className="product-card-image"><Image src={product.imageUrl} alt={product.name} width={900} height={900} /></div>
            <div className="product-card-copy">
              <h3>{product.name}</h3>
              <p className="product-description">{product.description}</p>
              <p className="service-price-fixed">{formatArsMinor(product.priceMinor)}</p>
              <p className="product-points">{product.points} puntos por compra</p>
            </div>
          </article>
        </ScrollReveal>)}
      </div>
    </section></ScrollReveal>)}

  </section>;
}
