import { PageHeading } from "@/components/shell";
import { LiveRanking } from "@/components/live-ranking";
import { ScrollReveal } from "@/components/scroll-reveal";
import { db } from "@/lib/db";
import { isExcludedTestLine, wasVerifiedInCaja } from "@/lib/verified-caja-history";
import { findPointRuleForService, getPointsConfiguration, isCajaSourceSaleId } from "@/lib/points";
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
    serviceDefinitions
      .filter((service) => normalized.includes(normalizeServiceLabel(service.name)) || normalizeServiceLabel(service.name).includes(normalized))
      .sort((left, right) => normalizeServiceLabel(right.name).length - normalizeServiceLabel(left.name).length)[0];
}

export default async function Ranking() {
  const points = await getPointsConfiguration();
  // El endpoint de sincronización de Caja solo guarda ventas CONFIRMED autenticadas.
  // Una cuenta registrada sin ventas no tiene filas y no entra en el ranking.
  const records = await db.serviceHistory.findMany({
    where: {
      kind: { in: ["SERVICE", "PRODUCT"] },
      quantity: { gt: 0 },
      user: { role: "CUSTOMER", active: true, demo: false }
    },
    include: { user: { include: { profile: true } } }
  });
  const rows = new Map<string, RankingRow>();
  for (const record of records) {
    if (!isCajaSourceSaleId(record.sourceSaleId) || isExcludedTestLine(record) || (record.confirmedByCajaAt === null && !wasVerifiedInCaja(record))) continue;
    const kind = record.kind as "SERVICE" | "PRODUCT";
    const rule = findPointRuleForService(record.serviceName, points.rules, kind);
    if (!rule) continue;
    const service = kind === "SERVICE" ? findCatalogService(record.serviceName) : null;
    if (kind === "SERVICE" && !service) continue;
    const column = kind === "PRODUCT" ? `product:${rule.slug}` : service!.slug;
    const name = `${record.user.profile?.firstName ?? "Usuario"} ${record.user.profile?.lastName ?? "Kairos"}`.trim();
    const row = rows.get(record.userId) ?? { userId: record.userId, name, totalPoints: 0, totalServices: 0, services: new Map<string, number>() };
    row.totalPoints += rule.points * record.quantity;
    if (kind === "SERVICE") row.totalServices += record.quantity;
    row.services.set(column, (row.services.get(column) ?? 0) + record.quantity);
    rows.set(record.userId, row);
  }

  const ranking = [...rows.values()].sort((left, right) => right.totalPoints - left.totalPoints || left.name.localeCompare(right.name, "es"));
  const serviceColumns: ServiceColumn[] = [
    ...serviceDefinitions
      .filter((service) => findPointRuleForService(service.name, points.rules, "SERVICE"))
      .map(({ slug, name, priceMinor }) => ({ slug, name, priceMinor })),
    ...points.rules.filter((rule) => rule.category === "Productos")
      .map((rule) => ({ slug: `product:${rule.slug}`, name: rule.name, priceMinor: rule.priceMinor }))
  ].sort((left, right) => right.priceMinor - left.priceMinor || left.name.localeCompare(right.name, "es"));

  return <section className="container page">
    <ScrollReveal glitch><PageHeading kicker="Kairos Club" title="Ranking en vivo"><p>El ranking se ordena por puntos acumulados. Se contabilizan servicios y productos de barbería confirmados en Kairos Caja. Las cantidades de una misma venta suman para quien la pagó. Los consumos ajenos a la barbería quedan fuera.</p></PageHeading></ScrollReveal>
    <ScrollReveal delay={140}><LiveRanking /></ScrollReveal>
    {ranking.length === 0 ? <ScrollReveal delay={260}><p className="panel">Todavía no hay ventas de servicios o productos de barbería sincronizadas.</p></ScrollReveal> : <ScrollReveal className="scroll-reveal-shell" delay={260}><div className="panel ranking-panel">
      <div className="ranking-table-wrap">
        <table className="ranking-table">
      <caption>Ranking de puntos acumulados por servicio y producto</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Nombre</th><th scope="col">Puntos</th><th scope="col">Servicios</th>{serviceColumns.map((service) => <th scope="col" key={service.slug}>{service.name}</th>)}</tr></thead>
      <tbody>{ranking.map((row, index) => <tr key={row.userId}><th scope="row">{index + 1}</th><td>{row.name}</td><td><strong>{row.totalPoints}</strong></td><td>{row.totalServices}</td>{serviceColumns.map((service) => <td key={service.slug}>{row.services.get(service.slug) ?? 0}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div></ScrollReveal>}
  </section>;
}
