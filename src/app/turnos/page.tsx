import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";
import { db } from "@/lib/db";
import { bookingEnabled } from "@/lib/booking";

export const dynamic = "force-dynamic";

const branchPhotos: Record<string, string> = {
  "los-troncos": "/sucursales/los-troncos.jpg",
  "pacheco-1": "/sucursales/pacheco-1.jpg",
  "pacheco-2": "/sucursales/pacheco-2.jpg"
};

export default async function Turnos() {
  const branches = await db.branch.findMany({
    where: { active: true },
    orderBy: { displayOrder: "asc" }
  });

  return <section className="container page branches-page">
    <ScrollReveal glitch><PageHeading kicker="Reservas" title={bookingEnabled ? "Elegí tu sucursal" : "Próximamente"}><p>{bookingEnabled ? "Elegí el local donde querés atenderte para continuar con tu reserva." : "La agenda online está temporalmente pausada. Volverá a estar disponible próximamente."}</p></PageHeading></ScrollReveal>
    <div className="grid-three branches-grid">
      {branches.map((branch, index) => <ScrollReveal className="scroll-reveal-shell" delay={index * 120} glitch={index === 0} key={branch.id}>
        <article className="panel branch-card turnos-branch-card">
          <div className="branch-image-wrap">
            {bookingEnabled ? <Link className="branch-image-link" href={`/turnos/los-troncos?branch=${encodeURIComponent(branch.slug)}`} aria-label={`Elegir ${branch.name} para reservar un turno`}>
              <Image src={branchPhotos[branch.slug] ?? "/sucursales/los-troncos.jpg"} alt={`Fachada de ${branch.name}`} width={900} height={1200} sizes="(max-width: 750px) 100vw, 33vw" className="branch-image" priority={index === 0} />
            </Link> : <Image src={branchPhotos[branch.slug] ?? "/sucursales/los-troncos.jpg"} alt={`Fachada de ${branch.name}`} width={900} height={1200} sizes="(max-width: 750px) 100vw, 33vw" className="branch-image" priority={index === 0} />}
          </div>
          <div className="branch-card-content">
            <MapPin size={21} className="accent" aria-hidden="true" />
            <h2>{branch.name}</h2>
            <p>{branch.address}</p>
            {!bookingEnabled && <p className="muted">Próximamente</p>}
          </div>
        </article>
      </ScrollReveal>)}
    </div>
  </section>;
}
