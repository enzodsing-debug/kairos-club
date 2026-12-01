import Link from "next/link";
import { ArrowUpRight, Scissors } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { publicCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Services() {
  const categories = await publicCatalog();
  return <section className="container page">
    <PageHeading kicker="Kairos Barbería" title="Servicios"><p>Explorá el catálogo y consultá disponibilidad por sucursal.</p></PageHeading>
    {categories.length === 0 && <p className="panel">Todavía no hay servicios publicados.</p>}
    {categories.map((category) => <section className="catalog-group" key={category.id}>
      <h2>{category.name}</h2><div className="grid-three">
        {category.services.map((service) => <Link href={`/servicios/${service.slug}`} className="action-card" key={service.id}>
          <Scissors size={20} className="accent" aria-hidden /><div>
            <h3>{service.name}</h3><p>{service.branches.length ? `${service.branches.length} ${service.branches.length === 1 ? "sucursal" : "sucursales"}` : "Consultar disponibilidad"}</p>
          </div><ArrowUpRight size={17} className="card-arrow" aria-hidden />
        </Link>)}
      </div></section>)}
  </section>;
}
