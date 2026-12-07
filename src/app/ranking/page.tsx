import { PageHeading } from "@/components/shell";
import { LiveRanking } from "@/components/live-ranking";
import { db } from "@/lib/db";
import { findPointRuleForService, getPointsConfiguration } from "@/lib/points";

export const dynamic = "force-dynamic";

type RankingRow = {
  userId: string;
  name: string;
  totalPoints: number;
  totalServices: number;
  services: Map<string, number>;
};

export default async function Ranking() {
  const [records, points] = await Promise.all([db.serviceHistory.findMany({
    include: { user: { include: { profile: true } } },
    orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }]
  }), getPointsConfiguration()]);
  const rows = new Map<string, RankingRow>();

  for (const record of records) {
    const name = `${record.user.profile?.firstName ?? "Usuario"} ${record.user.profile?.lastName ?? "Kairos"}`.trim();
    const rule = findPointRuleForService(record.serviceName, points.rules);
    const earned = (rule?.points ?? 0) * record.quantity;
    const row = rows.get(record.userId) ?? { userId: record.userId, name, totalPoints: 0, totalServices: 0, services: new Map<string, number>() };
    row.totalPoints += earned;
    row.totalServices += record.quantity;
    row.services.set(record.serviceName, (row.services.get(record.serviceName) ?? 0) + earned);
    rows.set(record.userId, row);
  }

  const ranking = [...rows.values()].sort((left, right) => right.totalPoints - left.totalPoints || left.name.localeCompare(right.name, "es"));
  const serviceColumns = [...new Set(records.map((record) => record.serviceName))].sort((left, right) => left.localeCompare(right, "es"));

  return <section className="container page">
    <PageHeading kicker="Kairos Club" title="Ranking en vivo"><p>El ranking se ordena por puntos acumulados. Los datos se actualizan automáticamente a medida que se registran nuevos servicios.</p></PageHeading>
    <LiveRanking />
    {ranking.length === 0 ? <p className="panel">Todavía no hay servicios registrados para mostrar.</p> : <div className="panel ranking-panel">
      <div className="ranking-table-wrap">
        <table className="ranking-table">
      <caption>Ranking de puntos acumulados por servicio</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Nombre</th><th scope="col">Puntos</th><th scope="col">Servicios</th>{serviceColumns.map((service) => <th scope="col" key={service}>{service}</th>)}</tr></thead>
      <tbody>{ranking.map((row, index) => <tr key={row.userId}><th scope="row">{index + 1}</th><td>{row.name}</td><td><strong>{row.totalPoints}</strong></td><td>{row.totalServices}</td>{serviceColumns.map((service) => <td key={service}>{row.services.get(service) ?? 0}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>}
  </section>;
}
