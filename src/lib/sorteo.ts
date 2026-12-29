import { db } from "@/lib/db";
import { isExcludedTestLine, wasVerifiedInCaja } from "@/lib/verified-caja-history";
import { findPointRuleForService, getPointsConfiguration, isCajaSourceSaleId } from "@/lib/points";
import { serviceDefinitions } from "@/lib/service-catalog";

export type SorteoRow = { userId: string; name: string; email: string; phone: string; points: number; services: number };

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function catalogService(name: string) {
  const value = normalize(name);
  return serviceDefinitions.find((service) => normalize(service.name) === value) ??
    serviceDefinitions.filter((service) => value.includes(normalize(service.name)) || normalize(service.name).includes(value))
      .sort((a, b) => normalize(b.name).length - normalize(a.name).length)[0];
}

export function currentBuenosAiresMonth() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  return `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}`;
}

export async function getSorteoRows(month: string): Promise<SorteoRow[]> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Mes inválido");
  const points = await getPointsConfiguration();
  const records = await db.serviceHistory.findMany({
    where: { kind: { in: ["SERVICE", "PRODUCT"] }, quantity: { gt: 0 }, user: { role: "CUSTOMER", active: true, demo: false } },
    include: { user: { include: { profile: true } } }
  });
  const rows = new Map<string, SorteoRow>();
  for (const record of records) {
    if (!isCajaSourceSaleId(record.sourceSaleId) || isExcludedTestLine(record) ||
      (record.confirmedByCajaAt === null && !wasVerifiedInCaja(record))) continue;
    const kind = record.kind as "SERVICE" | "PRODUCT";
    const rule = findPointRuleForService(record.serviceName, points.rules, kind);
    if (!rule || (kind === "SERVICE" && !catalogService(record.serviceName))) continue;
    const name = `${record.user.profile?.firstName ?? "Usuario"} ${record.user.profile?.lastName ?? "Kairos"}`.trim();
    const row = rows.get(record.userId) ?? {
      userId: record.userId, name, email: record.user.email, phone: record.user.profile?.phone ?? "", points: 0, services: 0
    };
    row.points += rule.points * record.quantity;
    if (kind === "SERVICE" && record.performedAt.toISOString().slice(0, 7) === month) row.services += record.quantity;
    rows.set(record.userId, row);
  }
  return [...rows.values()].filter((row) => row.services > 0)
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, "es"));
}
