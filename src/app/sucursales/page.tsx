import Image from "next/image";
import { MapPin } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { ScrollReveal } from "@/components/scroll-reveal";

const locations = [
  { slug: "los-troncos", name: "Los Troncos", address: "Alfredo Palacios 331, local 7, Los Troncos del Talar", photo: "/sucursales/los-troncos.jpg" },
  { slug: "pacheco-1", name: "Pacheco 1", address: "Hipólito Yrigoyen 443, General Pacheco", photo: "/sucursales/pacheco-1.jpg" },
  { slug: "pacheco-2", name: "Pacheco 2", address: "Hipólito Yrigoyen 397, General Pacheco", photo: "/sucursales/pacheco-2.jpg" }
] as const;

export default function Branches() {
  return <section className="container page branches-page">
    <ScrollReveal glitch><PageHeading kicker="Kairos Barbería" title="Sucursales"><p>Encontrá el local que te quede más cómodo.</p></PageHeading></ScrollReveal>
    <div className="grid-three branches-grid">{locations.map((location, index) => <ScrollReveal className="scroll-reveal-shell" delay={index * 120} glitch={index === 0} key={location.slug}><article id={location.slug} className="panel branch-card">
        <div className="branch-image-wrap"><Image src={location.photo} alt={`Fachada de Kairos Barbería en ${location.name}`} width={900} height={1200} sizes="(max-width: 750px) 100vw, 33vw" className="branch-image" priority={index === 0} /></div>
        <div className="branch-card-content">
          <MapPin size={21} className="accent" aria-hidden="true" />
          <h2>{location.name}</h2>
          <p>{location.address}</p>
        </div>
      </article></ScrollReveal>)}</div>
  </section>;
}
