import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { currentBuenosAiresMonth, getSorteoRows } from "@/lib/sorteo";

export const dynamic = "force-dynamic";

export default async function Sorteo({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  await requireAdmin();
  const selected = (await searchParams).mes;
  const mes = selected && /^\d{4}-(0[1-9]|1[0-2])$/.test(selected) ? selected : currentBuenosAiresMonth();
  const ranking = await getSorteoRows(mes);
  const nombres = ranking.flatMap((row) => Array.from({ length: row.services }, () => row.name));
  return <section className="container page admin">
    <p><Link href="/admin">← Administración</Link></p>
    <h1>Sorteo Kairos Club</h1>
    <p>Una participación por cada servicio confirmado durante {mes}. El orden de las personas sigue el ranking de puntos. Las compras de productos no agregan participaciones.</p>
    <form method="get" className="panel">
      <label htmlFor="mes">Mes del sorteo</label>{" "}
      <input id="mes" name="mes" type="month" defaultValue={mes} required />{" "}
      <button type="submit" className="button">Ver participantes</button>
    </form>
    <p><strong>{ranking.length} personas · {nombres.length} participaciones</strong></p>
    <p><a className="button" href={`/admin/sorteo/descargar?mes=${mes}`}>Descargar lista para Excel (CSV)</a></p>
    <label htmlFor="lista-sorteo">Nombres listos para copiar y pegar en la página de sorteo</label>
    <textarea id="lista-sorteo" readOnly value={nombres.join("\n")} rows={14} style={{ width: "100%", maxWidth: "100%" }} />
    <div className="panel ranking-table-wrap">
      <table className="ranking-table">
        <caption>Participantes y cantidad de chances</caption>
        <thead><tr><th># ranking</th><th>Nombre</th><th>Servicios del mes</th><th>Puntos del ranking</th><th>Correo</th><th>Teléfono</th></tr></thead>
        <tbody>{ranking.map((row, index) => <tr key={row.userId}><td>{index + 1}</td><td>{row.name}</td><td>{row.services}</td><td>{row.points}</td><td>{row.email}</td><td>{row.phone}</td></tr>)}</tbody>
      </table>
    </div>
  </section>;
}
