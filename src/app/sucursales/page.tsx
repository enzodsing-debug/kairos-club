import Image from "next/image";
import { MapPin } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { publicBranches } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const locations = [
  { slug: "los-troncos", name: "Los Troncos", address: "Alfredo Palacios 331, local 7, Los Troncos del Talar", photo: "/sucursales/los-troncos.jpg" },
  { slug: "pacheco-1", name: "Pacheco 1", address: "Hipólito Yrigoyen 443, General Pacheco", photo: "/sucursales/pacheco-1.jpg" },
  { slug: "pacheco-2", name: "Pacheco 2", address: "Hipólito Yrigoyen 397, General Pacheco", photo: "/sucursales/pacheco-2.jpg" }
] as const;

export default async function Branches() {
  const branches = await publicBranches();
  return <section className="container page branches-page">
    <PageHeading kicker="Kairos Barbería" title="Sucursales"><p>Encontrá el local que te quede más cómodo.</p></PageHeading>
    <div className="grid-three branches-grid">{locations.map((location, index) => {
      const branch = branches.find((item) => item.slug === location.slug);
      return <article id={location.slug} className="panel branch-card" key={location.slug} style={{ animationDelay: `${index * 220}ms` }}>
        <div className="branch-image-wrap"><Image src={location.photo} alt={`Fachada de Kairos Barbería en ${location.name}`} width={900} height={1200} sizes="(max-width: 750px) 100vw, 33vw" className="branch-image" priority={index === 0} /></div>
        <div className="branch-card-content">
          <MapPin size={21} className="accent" aria-hidden="true" />
          <h2>{location.name}</h2>
          <p>{location.address}</p>
          {branch?.openingHours && <p className="muted preserve-lines">{branch.openingHours}</p>}
          {branch?.phone && <p>{branch.phone}</p>}
          {branch?.mapsUrl && <a href={branch.mapsUrl} target="_blank" rel="noopener noreferrer">Ver en Maps</a>}
          {branch?.reviewUrl && <a href={branch.reviewUrl} target="_blank" rel="noopener noreferrer">Dejar una reseña en Google</a>}
        </div>
      </article>;
    })}</div>
  </section>;
}
