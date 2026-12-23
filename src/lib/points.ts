import { db } from "./db";
import { isFeaturedBarber } from "./barbers";
import { isExcludedTestLine, wasVerifiedInCaja } from "./verified-caja-history";
import { defaultPointRewards, defaultPointServiceRules, defaultPointsSettings, normalizePointName, type PointReward, type PointServiceRule } from "./points-catalog";

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
}

export function findPointRuleForService(name: string, rules: PointServiceRule[], kind: "SERVICE" | "PRODUCT" = "SERVICE", barber?: { name?: string | null; slug?: string | null; controlId?: string | null } | null) {
  const serviceName = kind === "SERVICE" && normalizePointName(name) === "corte" && isFeaturedBarber(barber ?? {})
    ? "Corte Santi Kairos"
    : name;
  const normalized = normalizePointName(serviceName);
  const premium = /premium/i.test(name);
  const barberProduct = /^(cera|polvo texturizador|beard oil|serum|shampoo|aceite para barba)(?: |$)/.test(normalized);
  if (kind === "PRODUCT" && !barberProduct) return undefined;
  const relevant = rules.filter((rule) => kind === "PRODUCT" ? rule.category === "Productos" : rule.category !== "Productos");
  const exact = relevant.find((rule) => normalizePointName(rule.name) === normalized);
  if (exact) return exact;

  // Solo se reconocen prestaciones y productos de barbería. La coincidencia por
  // subcadenas genéricas acreditaba consumos ajenos y servicios equivocados.
  const slug = kind === "PRODUCT"
    ? normalized.startsWith("cera ") || normalized === "cera" ? "cera"
      : normalized.startsWith("polvo texturizador") ? "polvo-texturizador" : null
    : normalized.includes("corte jubilado") ? "corte-jubilado"
      : normalized.includes("corte barba") ? "corte-barba"
      : normalized.includes("alisado") ? "alisado-corte"
      : normalized.includes("corte color") || normalized.includes("color tintura") ? "color-comun"
      : normalized.includes("global") && premium ? "global-premium"
      : normalized.includes("global") ? "global"
      : normalized.includes("mechas") && premium ? "mechas-premium"
      : normalized.includes("mechas") ? "mechas"
      : normalized === "barba" ? "barba"
      : normalized === "corte" ? "corte" : null;
  return slug ? relevant.find((rule) => rule.slug === slug) : undefined;
}

export function isCajaSourceSaleId(value: string) {
  return /^sale_[a-f0-9-]{36}:(?:\d+|product)$/.test(value);
}

export async function getPointsConfiguration() {
  const [settings, rules, rewards] = await Promise.all([
    db.pointsSettings.findUnique({ where: { id: "main" } }),
    db.pointsServiceRule.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
    db.pointsReward.findMany({ where: { active: true }, orderBy: [{ pointsCost: "asc" }, { displayOrder: "asc" }] })
  ]);
  const configuredRules = rules.map((rule) => ({ ...rule, active: true })) as PointServiceRule[];
  const defaultRules = defaultPointServiceRules.map((rule, index) => ({ id: `default-${rule.slug}`, ...rule, active: true, displayOrder: index })) as PointServiceRule[];
  const configuredNames = new Set(configuredRules.map((rule) => normalizePointName(rule.name)));
  const mergedRules = configuredRules.length
    ? [...configuredRules, ...defaultRules.filter((rule) => !configuredNames.has(normalizePointName(rule.name)))]
    : defaultRules;
  return {
    settings: settings ?? { id: "main", ...defaultPointsSettings },
    rules: mergedRules,
    rewards: (rewards.length ? rewards : defaultPointRewards.map((reward, index) => ({ id: `default-reward-${index}`, ...reward, description: reward.description ?? null, active: true, displayOrder: index }))) as PointReward[],
    bonuses: []
  };
}

export async function syncServiceHistoryPoints(userId: string) {
  const config = await getPointsConfiguration();
  const history = await db.serviceHistory.findMany({ where: { userId }, orderBy: { performedAt: "asc" } });
  const eligibleHistory = history.filter((record) =>
    ["SERVICE", "PRODUCT"].includes(record.kind) && record.quantity > 0 && isCajaSourceSaleId(record.sourceSaleId) && !isExcludedTestLine(record) && (record.confirmedByCajaAt !== null || wasVerifiedInCaja(record)) && !!findPointRuleForService(record.serviceName, config.rules, record.kind as "SERVICE" | "PRODUCT", { name: record.barberName })
  );
  const controlBranchIds = [...new Set(history.map((record) => record.branchId).filter((value): value is string => Boolean(value)))];
  const branches = controlBranchIds.length ? await db.branch.findMany({ where: { OR: [{ id: { in: controlBranchIds } }, { controlId: { in: controlBranchIds } }] }, select: { id: true, controlId: true } }) : [];
  const branchIds = new Map<string, string>();
  for (const branch of branches) {
    branchIds.set(branch.id, branch.id);
    if (branch.controlId) branchIds.set(branch.controlId, branch.id);
  }
  const eligibleHistoryIds = new Set(eligibleHistory.map((record) => record.id));
  const existing = await db.pointsLedger.findMany({ where: { userId }, select: { id: true, kind: true, sourceServiceHistoryId: true } });
  const staleIds = existing
    .filter((item) => item.kind !== "MANUAL_ADJUSTMENT" && (item.kind !== "EARNED" && item.kind !== "BOOKING_BONUS" || item.kind === "EARNED" && (!item.sourceServiceHistoryId || !eligibleHistoryIds.has(item.sourceServiceHistoryId))))
    .map((item) => item.id);
  const existingIds = new Set(existing.map((item) => item.sourceServiceHistoryId));
  const updates = eligibleHistory.map((record) => {
    const rule = findPointRuleForService(record.serviceName, config.rules, record.kind as "SERVICE" | "PRODUCT", { name: record.barberName })!;
    const data = {
      userId,
      branchId: branchIds.get(record.branchId) ?? null,
      serviceRuleId: rule.id.startsWith("default-") ? null : rule.id,
      kind: "EARNED",
      pointsDelta: rule.points * record.quantity,
      amountMinor: rule.priceMinor * record.quantity,
      note: `${record.quantity} × ${record.serviceName}`,
      expiresAt: addMonths(record.performedAt, config.settings.validityMonths)
    };
    return db.pointsLedger.upsert({
      where: { sourceServiceHistoryId: record.id },
      create: { ...data, sourceServiceHistoryId: record.id },
      update: data
    });
  });
  if (staleIds.length || updates.length) await db.$transaction([
    ...(staleIds.length ? [db.pointsLedger.deleteMany({ where: { id: { in: staleIds } } })] : []),
    ...updates
  ]);
  return eligibleHistory.filter((record) => !existingIds.has(record.id)).length;
}

export async function getPointsSnapshot(userId: string) {
  await syncServiceHistoryPoints(userId);
  const now = new Date();
  const [ledger, redemptions] = await Promise.all([
    db.pointsLedger.findMany({ where: { userId, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, orderBy: { createdAt: "desc" } }),
    db.pointsRedemption.findMany({ where: { userId, status: "CONFIRMED", reversedAt: null }, orderBy: { createdAt: "desc" } })
  ]);
  const earned = ledger.reduce((sum, item) => sum + item.pointsDelta, 0);
  const redeemed = redemptions.reduce((sum, item) => sum + item.points, 0);
  return { balance: Math.max(0, earned - redeemed), ledger, redemptions, earned, redeemed };
}
