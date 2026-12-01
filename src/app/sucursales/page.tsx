import { MapPin } from "lucide-react";
import { PageHeading } from "@/components/shell";
import { publicBranches } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Branches() {
  const branches = await publicBranches();
  return <section className="container page">
    <PageHeading kicker="Kairos Barbería" title="Sucursales"><p>Encontrá el local que te quede más cómodo.</p></PageHeading>
    <div className="grid-three">{branches.map((branch) => <article id={branch.slug} className="panel stack" key={branch.id}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Administrator-managed external media. */}
      {branch.photoUrl && <img className="catalog-photo" src={branch.photoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />}
      <MapPin size={23} className="accent" aria-hidden /><h2>{branch.name}</h2>
      {branch.description && <p>{branch.description}</p>}
      {branch.address && <p>{branch.address}</p>}
      {branch.openingHours && <p className="muted preserve-lines">{branch.openingHours}</p>}
      {branch.phone && <p>{branch.phone}</p>}
      {branch.mapsUrl && <a href={branch.mapsUrl} target="_blank" rel="noopener noreferrer">Ver en Maps</a>}
      {branch.reviewUrl && <a href={branch.reviewUrl} target="_blank" rel="noopener noreferrer">Dejar una reseña en Google</a>}
      {!branch.address && !branch.openingHours && <p className="muted">Información de contacto en preparación.</p>}
    </article>)}</div>
    {branches.length === 0 && <p className="panel">Todavía no hay sucursales publicadas.</p>}
  </section>;
}
