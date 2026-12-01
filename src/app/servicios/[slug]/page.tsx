import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { publicService } from "@/lib/catalog";
import { db } from "@/lib/db";
import { visiblePrice } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function ServiceDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [service, settings] = await Promise.all([publicService(slug), db.catalogSettings.findUnique({ where: { id: "main" } })]);
  if (!service) notFound();
  const fallback = settings?.priceLabel ?? "Consultar precio";
  const showBookingInfo = service.bookingAvailable && service.branches.some((item) => item.bookingEnabled);
  return <section className="container page">
    <Link href="/servicios" className="back-link">← Todos los servicios</Link>
    <PageHeading kicker={service.category.name} title={service.name}>
      {service.variant && <p>{service.variant}</p>}{service.description && <p>{service.description}</p>}
    </PageHeading>
    {/* eslint-disable-next-line @next/next/no-img-element -- URLs refer to administrator-managed media and bypass the image proxy. */}
    {service.coverUrl && <img className="catalog-photo" src={service.coverUrl} alt="" referrerPolicy="no-referrer" />}
    {service.branches.length ? <div className="grid-three">
      {service.branches.map((offer) => {
        const price = visiblePrice(offer, fallback);
        return <article className="panel stack" key={offer.branchId}>
          <MapPin size={19} className="accent" aria-hidden /><h2>{offer.branch.name}</h2>
          {offer.durationMinutes && <p className="muted">{offer.durationMinutes} min aprox.</p>}
          <p>{price.promotion ? <><del className="muted">{price.normal}</del> <strong>{price.promotion}</strong></> : <strong>{price.normal}</strong>}</p>
          {price.promotion && <p className="muted">{offer.promoTerms}</p>}
          <Link href={`/sucursales#${offer.branch.slug}`}>Ver sucursal</Link>
        </article>;
      })}
    </div> : <div className="panel stack"><p>{fallback}</p><Link href="/sucursales">Consultar en una sucursal</Link></div>}
    {showBookingInfo && <p className="muted">La reserva online está en preparación. Consultá con tu sucursal.</p>}
    {service.galleryUrls.length > 0 && <section className="catalog-group"><h2>Galería</h2><div className="grid-three">
      {/* eslint-disable-next-line @next/next/no-img-element -- Administrator-managed external media. */}
      {service.galleryUrls.map((url, i) => <img className="catalog-photo" key={`${url}-${i}`} src={url} alt="" loading="lazy" referrerPolicy="no-referrer" />)}
    </div></section>}
  </section>;
}
