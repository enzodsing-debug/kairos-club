import Image from "next/image";
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { publicProducts } from "@/lib/catalog";
import { formatArsMinor } from "@/lib/service-catalog";

export const dynamic = "force-dynamic";

export default function Products() {
  const productGroups = [...new Set(publicProducts.map((product) => product.group))];

  return <section className="container page">
    <ScrollReveal glitch><PageHeading kicker="Kairos Barbería" title="Productos">
      <p>Conocé los productos que usamos y recomendamos para cuidar tu estilo en casa.</p>
    </PageHeading></ScrollReveal>

    {productGroups.map((group, groupIndex) => <ScrollReveal className="scroll-reveal-shell" delay={groupIndex * 120} glitch={groupIndex === 0} key={group}>
      <section className="catalog-group">
        <h2>{group}</h2>
        <div className="grid-three product-grid">
          {publicProducts.filter((product) => product.group === group).map((product, productIndex) => <ScrollReveal className="scroll-reveal-shell" delay={productIndex * 100} key={product.slug}>
            <article className="panel stack product-card">
              <div className="product-card-image">
                <Image src={product.imageUrl} alt={product.name} width={900} height={900} />
              </div>
              <div className="product-card-copy">
                <h3>{product.name}</h3>
                <p className="product-description">{product.description}</p>
                <p className="service-price-fixed">{formatArsMinor(product.priceMinor)}</p>
                <p className="product-points">{product.points} puntos por compra</p>
              </div>
            </article>
          </ScrollReveal>)}
        </div>
      </section>
    </ScrollReveal>)}
  </section>;
}
