import { db } from "./db";
import { defaultPointRewards, defaultPointServiceRules, defaultPointsSettings, normalizePointName, type PointReward, type PointServiceRule } from "./points-catalog";

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
}

export function findPointRuleForService(name: string, rules: PointServiceRule[]) {
  const normalized = normalizePointName(name);
  const aliases = normalized.includes("corte jubilado") ? ["corte-jubilado"] :
    normalized.includes("corte barba") ? ["corte-barba"] :
    normalized.includes("alisado") ? ["alisado-corte"] :
    normalized.includes("color") ? ["color-comun"] :
    normalized.includes("global premium") ? ["global-premium"] :
    normalized.includes("global") ? ["global"] :
    normalized.includes("mechas premium") ? ["mechas-premium"] :
    normalized.includes("mechas") ? ["mechas"] : [];
  const aliased = aliases.map((slug) => rules.find((rule) => rule.slug === slug)).find(Boolean);
  if (aliased) return aliased;
  return rules.find((rule) => normalizePointName(rule.name) === normalized) ??
    rules.find((rule) => normalized.includes(normalizePointName(rule.name)) || normalizePointName(rule.name).includes(normalized));
}

export async function getPointsConfiguration() {
  const [settings, rules, rewards] = await Promise.all([
    db.pointsSettings.findUnique({ where: { id: "main" } }),
    db.pointsServiceRule.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
    db.pointsReward.findMany({ where: { active: true }, orderBy: [{ pointsCost: "asc" }, { displayOrder: "asc" }] })
  ]);
  return {
    settings: settings ?? { id: "main", ...defaultPointsSettings },
    rules: (rules.length ? rules : defaultPointServiceRules.map((rule, index) => ({ id: `default-${rule.slug}`, ...rule, active: true, displayOrder: index }))) as PointServiceRule[],
    rewards: (rewards.length ? rewards : defaultPointRewards.map((reward, index) => ({ id: `default-reward-${index}`, ...reward, description: reward.description ?? null, active: true, displayOrder: index }))) as PointReward[],
    bonuses: []
  };
}

export async function syncServiceHistoryPoints(userId: string) {
  const config = await getPointsConfiguration();
  const history = await db.serviceHistory.findMany({ where: { userId }, orderBy: { performedAt: "asc" } });
  const eligibleHistory = history.filter((record) =>
    ["SERVICE", "PRODUCT"].includes(record.kind) && record.quantity > 0 && !!findPointRuleForService(record.serviceName, config.rules)
  );
  const eligibleHistoryIds = new Set(eligibleHistory.map((record) => record.id));
  const controlBranchIds = [...new Set(history.map((record) => record.branchId).filter((value): value is string => Boolean(value)))];
  const branches = controlBranchIds.length ? await db.branch.findMany({ where: { OR: [{ id: { in: controlBranchIds } }, { controlId: { in: controlBranchIds } }] }, select: { id: true, controlId: true } }) : [];
  const branchIds = new Map<string, string>();
  for (const branch of branches) {
    branchIds.set(branch.id, branch.id);
    if (branch.controlId) branchIds.set(branch.controlId, branch.id);
  }
  const existing = await db.pointsLedger.findMany({ where: { userId }, select: { id: true, kind: true, sourceServiceHistoryId: true } });
  const staleIds = existing
    .filter((item) => item.kind !== "EARNED" || !item.sourceServiceHistoryId || !eligibleHistoryIds.has(item.sourceServiceHistoryId))
    .map((item) => item.id);
  const synced = new Set(existing.filter((item) => item.kind === "EARNED" && item.sourceServiceHistoryId && eligibleHistoryIds.has(item.sourceServiceHistoryId)).map((item) => item.sourceServiceHistoryId));
  const pending = eligibleHistory.flatMap((record) => {
    if (synced.has(record.id)) return [];
    const rule = findPointRuleForService(record.serviceName, config.rules);
    if (!rule) return [];
    return [{
      userId,
      branchId: branchIds.get(record.branchId) ?? null,
      serviceRuleId: rule.id.startsWith("default-") ? null : rule.id,
      sourceServiceHistoryId: record.id,
      kind: "EARNED",
      pointsDelta: rule.points * record.quantity,
      amountMinor: rule.priceMinor * record.quantity,
      note: `${record.quantity} × ${record.serviceName}`,
      expiresAt: addMonths(record.performedAt, config.settings.validityMonths)
    }];
  });
  if (staleIds.length || pending.length) {
    await db.$transaction([
      ...(staleIds.length ? [db.pointsLedger.deleteMany({ where: { id: { in: staleIds } } })] : []),
      ...pending.map((data) => db.pointsLedger.create({ data }))
    ]);
  }
  return pending.length;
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
