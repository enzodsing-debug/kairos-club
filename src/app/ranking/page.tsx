import { PageHeading } from "@/components/shell";
import { LiveRanking } from "@/components/live-ranking";
import { db } from "@/lib/db";
import { fetchMemberServiceSourceIds } from "@/lib/control-sync";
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
  const now = new Date();
  const candidates = await db.user.findMany({
    where: {
      role: "CUSTOMER",
      OR: [
        { serviceHistory: { some: { kind: { in: ["SERVICE", "PRODUCT"] }, quantity: { gt: 0 } } } },
        { pointsLedger: { some: { kind: "EARNED", sourceServiceHistoryId: { not: null } } } }
      ]
    },
    select: { id: true }
  });

  // Caja is the source of truth. A failed verification never falls back to stale Club history.
  const verifiedByUser = new Map<string, Set<string>>();
  for (let index = 0; index < candidates.length; index += 8) {
    const batch = await Promise.all(candidates.slice(index, index + 8).map(async (candidate) => {
      const sourceIds = await fetchMemberServiceSourceIds(candidate.id);
      return sourceIds ? [candidate.id, sourceIds] as const : null;
    }));
    for (const result of batch) {
      if (result) verifiedByUser.set(result[0], result[1]);
    }
  }

  const verifiedSourceIds = [...new Set([...verifiedByUser.values()].flatMap((ids) => [...ids]))];
  const [ledger, points] = await Promise.all([
    verifiedSourceIds.length ? db.pointsLedger.findMany({
      where: {
        kind: "EARNED",
        sourceServiceHistoryId: { not: null },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
      },
      select: { userId: true, pointsDelta: true, sourceServiceHistoryId: true }
    }) : [],
    getPointsConfiguration()
  ]);
  const sourceHistoryIds = [...new Set(ledger.map((item) => item.sourceServiceHistoryId).filter((value): value is string => Boolean(value)))];
  const records = sourceHistoryIds.length ? await db.serviceHistory.findMany({
    where: { id: { in: sourceHistoryIds }, kind: { in: ["SERVICE", "PRODUCT"] }, quantity: { gt: 0 } },
    include: { user: { include: { profile: true } } }
  }) : [];
  const recordsById = new Map(records.map((record) => [record.id, record]));
  const liveHistoryIds = new Set(records.filter((record) => verifiedByUser.get(record.userId)?.has(record.sourceSaleId)).map((record) => record.id));
  const rows = new Map<string, RankingRow>();

  for (const entry of ledger) {
    if (!entry.sourceServiceHistoryId || !liveHistoryIds.has(entry.sourceServiceHistoryId)) continue;
    const record = recordsById.get(entry.sourceServiceHistoryId);
    if (!record) continue;
    const service = findCatalogService(record.serviceName);
    if (!service || !findPointRuleForService(record.serviceName, points.rules)) continue;
    const name = `${record.user.profile?.firstName ?? "Usuario"} ${record.user.profile?.lastName ?? "Kairos"}`.trim();
    const row = rows.get(entry.userId) ?? { userId: entry.userId, name, totalPoints: 0, totalServices: 0, services: new Map<string, number>() };
    row.totalPoints += entry.pointsDelta;
    row.totalServices += record.quantity;
    row.services.set(service.slug, (row.services.get(service.slug) ?? 0) + record.quantity);
    rows.set(entry.userId, row);
  }

  const ranking = [...rows.values()].sort((left, right) => right.totalPoints - left.totalPoints || left.name.localeCompare(right.name, "es"));
  const serviceColumns: ServiceColumn[] = serviceDefinitions
    .filter((service) => findPointRuleForService(service.name, points.rules))
    .map(({ slug, name, priceMinor }) => ({ slug, name, priceMinor }))
    .sort((left, right) => right.priceMinor - left.priceMinor || left.name.localeCompare(right.name, "es"));

  return <section className="container page">
    <PageHeading kicker="Kairos Club" title="Ranking en vivo"><p>El ranking se ordena por puntos acumulados. Solo se contabilizan servicios de barbería confirmados y respaldados por Kairos Caja; los productos y consumos ajenos a la barbería quedan fuera.</p></PageHeading>
    <LiveRanking />
    {ranking.length === 0 ? <p className="panel">Todavía no hay servicios válidos para mostrar.</p> : <div className="panel ranking-panel">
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
