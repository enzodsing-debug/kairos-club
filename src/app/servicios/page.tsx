import Link from "next/link";
import { ArrowUpRight, Scissors } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { publicCatalog } from "@/lib/catalog";
import { getPointsConfiguration, findPointRuleForService } from "@/lib/points";
import { formatArsMinor, webReservationPriceMinor } from "@/lib/service-catalog";

export const dynamic = "force-dynamic";

export default async function Services() {
  const [categories, points] = await Promise.all([publicCatalog(), getPointsConfiguration()]);
  return <section className="container page">
    <PageHeading kicker="Kairos Barbería" title="Servicios"><p>Conocé todos nuestros servicios. La reserva online suma un adicional fijo de $5.000 al precio del local.</p></PageHeading>
    {categories.length === 0 && <p className="panel">Todavía no hay servicios publicados.</p>}
    {categories.map((category) => <section className="catalog-group" key={category.id}>
      <h2>{category.name}</h2><div className="grid-three">
        {category.services.map((service) => <Link href={`/servicios/${service.slug}`} className="action-card" key={service.id}>
          <Scissors size={20} className="accent" aria-hidden /><div>
            <h3>{service.name}</h3>
            {(() => {
              const localPrice = service.branches.map((branch) => branch.priceMinor).filter((price): price is number => price !== null).sort((a, b) => a - b)[0] ?? null;
              const webPrice = webReservationPriceMinor(localPrice);
              const rule = findPointRuleForService(service.name, points.rules);
              return <>
                {webPrice === null ? <p>Consultar precio</p> : <p className="service-card-prices"><span>Local {formatArsMinor(localPrice)}</span><span>Web {formatArsMinor(webPrice)}</span></p>}
                {rule && <p className="service-points"><span>{rule.points} puntos por servicio</span><span>Acumulás {rule.points} pts</span></p>}
              </>;
            })()}
          </div><ArrowUpRight size={17} className="card-arrow" aria-hidden />
        </Link>)}
      </div></section>)}
  </section>;
}
