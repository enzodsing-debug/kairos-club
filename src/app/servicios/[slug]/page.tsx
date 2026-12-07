import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { publicService } from "@/lib/catalog";
import { db } from "@/lib/db";
import { findPointRuleForService, getPointsConfiguration } from "@/lib/points";
import { visiblePrice } from "@/lib/pricing";
import { formatArsMinor, webReservationPriceMinor, WEB_RESERVATION_FEE_MINOR } from "@/lib/service-catalog";

export const dynamic = "force-dynamic";

export default async function ServiceDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [service, settings, points] = await Promise.all([publicService(slug), db.catalogSettings.findUnique({ where: { id: "main" } }), getPointsConfiguration()]);
  if (!service) notFound();
  const fallback = settings?.priceLabel ?? "Consultar precio";
  const showBookingInfo = service.bookingAvailable && service.branches.some((item) => item.bookingEnabled);
  const pointRule = findPointRuleForService(service.name, points.rules);
  return <section className="container page">
    <Link href="/servicios" className="back-link">← Todos los servicios</Link>
    <PageHeading kicker={service.category.name} title={service.name}>
      {service.variant && <p>{service.variant}</p>}{service.description && <p>{service.description}</p>}{pointRule && <p className="service-points-detail">{pointRule.points} puntos por servicio · acumulás puntos cada vez que realizás este servicio</p>}
    </PageHeading>
    {/* eslint-disable-next-line @next/next/no-img-element -- URLs refer to administrator-managed media and bypass the image proxy. */}
    {service.coverUrl && <img className="catalog-photo" src={service.coverUrl} alt="" referrerPolicy="no-referrer" />}
    {service.branches.length ? <div className="grid-three">
      {service.branches.map((offer) => {
        const price = visiblePrice(offer, fallback);
        return <article className="panel stack" key={offer.branchId}>
          <MapPin size={19} className="accent" aria-hidden /><h2>{offer.branch.name}</h2>
          {offer.durationMinutes && <p className="muted">{offer.durationMinutes} min aprox.</p>}
          {offer.priceMinor === null ? <p><strong>{price.normal}</strong></p> : <div className="service-price-grid">
            <p><span>Precio en local</span><strong>{price.normal}</strong></p>
            <p><span>Reserva web</span><strong>{formatArsMinor(webReservationPriceMinor(offer.priceMinor)!)}</strong></p>
          </div>}
          {price.promotion && <p className="muted">Promoción vigente en local: {price.promotion}. {offer.promoTerms}</p>}
          {offer.priceMinor !== null && <p className="muted">La reserva web incluye un adicional de {formatArsMinor(WEB_RESERVATION_FEE_MINOR)}.</p>}
          <Link href={"/sucursales#" + offer.branch.slug}>Ver sucursal</Link>
        </article>;
      })}
    </div> : <div className="panel stack"><p>{fallback}</p><Link href="/sucursales">Consultar en una sucursal</Link></div>}
    {showBookingInfo && <p className="muted">La reserva online está en preparación. Consultá con tu sucursal.</p>}
    {service.galleryUrls.length > 0 && <section className="catalog-group"><h2>Galería</h2><div className="grid-three">
      {/* eslint-disable-next-line @next/next/no-img-element -- Administrator-managed external media. */}
      {service.galleryUrls.map((url, i) => <img className="catalog-photo" key={url + "-" + i} src={url} alt="" loading="lazy" referrerPolicy="no-referrer" />)}
    </div></section>}
  </section>;
}
