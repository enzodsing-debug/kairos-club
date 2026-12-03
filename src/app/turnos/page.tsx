import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Turnos() {
  const branches = await db.branch.findMany({
    where: { active: true },
    include: { barbers: { where: { active: true }, orderBy: { displayOrder: "asc" } } },
    orderBy: { displayOrder: "asc" }
  });
  return <section className="container page"><PageHeading kicker="Reservas" title="Elegí tu sucursal"><p>Empezamos con Los Troncos. Las demás agendas se habilitarán cuando estén configuradas.</p></PageHeading>
    <div className="grid-three">{branches.map((branch) => <article className="panel stack" key={branch.id}>
      <h2>{branch.name}</h2><p>{branch.address}</p>
      {branch.barbers.length > 0 && <div aria-label={`Barberos de ${branch.name}`} style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: ".5rem" }}>
        {branch.barbers.map((barber) => <div key={barber.id} style={{ display: "grid", gap: ".35rem", minWidth: 0, textAlign: "center", fontSize: ".78rem" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Fotos propias del equipo. */}
          {barber.photoUrl && <img src={barber.photoUrl} alt={`Foto de ${barber.name}`} loading="lazy" style={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: "center 30%", borderRadius: ".45rem" }} />}
          <span>{barber.name}</span>
        </div>)}
      </div>}
      {branch.slug === "los-troncos" ? <Link className="button" href="/turnos/los-troncos">Elegir barbero</Link> : <p className="muted">Reservas próximamente</p>}
    </article>)}</div>
  </section>;
}
