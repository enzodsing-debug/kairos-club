import { PageHeading } from "@/components/shell";
import { LiveRanking } from "@/components/live-ranking";
import { db } from "@/lib/db";
import { findPointRuleForService, getPointsConfiguration } from "@/lib/points";
import { serviceDefinitions } from "@/lib/service-catalog";

export const dynamic = "force-dynamic";

type RankingRow = {
  userId: string;
  name: string;
  totalPoints: number;
  totalServices: number;
  services: Map<string, number>;
};

type ServiceColumn = {
  slug: string;
  name: string;
  priceMinor: number;
};

function normalizeServiceLabel(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function findCatalogService(name: string) {
  const normalized = normalizeServiceLabel(name);
  return serviceDefinitions.find((service) => normalizeServiceLabel(service.name) === normalized) ??
    serviceDefinitions.find((service) => normalized.includes(normalizeServiceLabel(service.name)) || normalizeServiceLabel(service.name).includes(normalized));
}

export default async function Ranking() {
  const [records, points] = await Promise.all([db.serviceHistory.findMany({
    include: { user: { include: { profile: true } } },
    orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }]
  }), getPointsConfiguration()]);
  const rows = new Map<string, RankingRow>();

  for (const record of records) {
    if (record.kind !== "SERVICE") continue;
    const service = findCatalogService(record.serviceName);
    if (!service) continue;
    const name = `${record.user.profile?.firstName ?? "Usuario"} ${record.user.profile?.lastName ?? "Kairos"}`.trim();
    const rule = findPointRuleForService(record.serviceName, points.rules);
    if (!rule) continue;
    const earned = rule.points * record.quantity;
    const row = rows.get(record.userId) ?? { userId: record.userId, name, totalPoints: 0, totalServices: 0, services: new Map<string, number>() };
    row.totalPoints += earned;
    row.totalServices += record.quantity;
    row.services.set(service.slug, (row.services.get(service.slug) ?? 0) + record.quantity);
    rows.set(record.userId, row);
  }

  const ranking = [...rows.values()].sort((left, right) => right.totalPoints - left.totalPoints || left.name.localeCompare(right.name, "es"));
  const serviceColumns: ServiceColumn[] = serviceDefinitions
    .filter((service) => findPointRuleForService(service.name, points.rules))
    .map(({ slug, name, priceMinor }) => ({ slug, name, priceMinor }))
    .sort((left, right) => right.priceMinor - left.priceMinor || left.name.localeCompare(right.name, "es"));

  return <section className="container page">
    <PageHeading kicker="Kairos Club" title="Ranking en vivo"><p>El ranking se ordena por puntos acumulados. Solo se contabilizan servicios de barbería registrados en Kairos Club; los datos se actualizan automáticamente.</p></PageHeading>
    <LiveRanking />
    {ranking.length === 0 ? <p className="panel">Todavía no hay servicios registrados para mostrar.</p> : <div className="panel ranking-panel">
      <div className="ranking-table-wrap">
        <table className="ranking-table">
      <caption>Ranking de puntos acumulados por servicio</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Nombre</th><th scope="col">Puntos</th><th scope="col">Servicios</th>{serviceColumns.map((service) => <th scope="col" key={service.slug}>{service.name}</th>)}</tr></thead>
      <tbody>{ranking.map((row, index) => <tr key={row.userId}><th scope="row">{index + 1}</th><td>{row.name}</td><td><strong>{row.totalPoints}</strong></td><td>{row.totalServices}</td>{serviceColumns.map((service) => <td key={service.slug}>{row.services.get(service.slug) ?? 0}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>}
  </section>;
}
