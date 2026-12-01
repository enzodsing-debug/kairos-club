import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Turnos() {
  const branches = await db.branch.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } });
  return <section className="container page"><PageHeading kicker="Reservas" title="Elegí tu sucursal"><p>Empezamos con Los Troncos. Las demás agendas se habilitarán cuando estén configuradas.</p></PageHeading>
    <div className="grid-three">{branches.map((branch) => <article className="panel stack" key={branch.id}>
      <h2>{branch.name}</h2><p>{branch.address}</p>
      {branch.slug === "los-troncos" ? <Link className="button" href="/turnos/los-troncos">Elegir barbero</Link> : <p className="muted">Reservas próximamente</p>}
    </article>)}</div>
  </section>;
}
