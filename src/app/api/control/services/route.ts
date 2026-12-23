import { db } from "@/lib/db";
import { findPointRuleForService, getPointsConfiguration, syncServiceHistoryPoints } from "@/lib/points";

export const dynamic = "force-dynamic";

type IncomingProduct = { name: string; quantity?: number };
type IncomingService = {
  saleId: string;
  transactionNumber?: string;
  clubMemberId?: string;
  email?: string;
  operationalDate: string;
  createdAt?: string;
  branchId: string;
  branchName: string;
  barberName?: string;
  paymentMethod?: string;
  services?: Array<{ name: string; quantity?: number }>;
  product?: IncomingProduct | null;
  status: "CONFIRMED" | "CANCELLED";
  testOnly?: boolean;
};

function unauthorized(request: Request) {
  const secret = process.env.KAIROS_CLUB_SYNC_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  return typeof secret !== "string" || secret.length < 32 || !authorization.startsWith("Bearer ") || authorization.slice(7) !== secret;
}

type PointMatch = {
  kind: "SERVICE" | "PRODUCT";
  name: string;
  ruleId: string | null;
  slug: string | null;
  points: number;
};

export async function GET(request: Request) {
  if (unauthorized(request)) return Response.json({ error: "No autorizado" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const services = params.getAll("service").map((name) => name.trim()).filter(Boolean).slice(0, 100);
  const products = params.getAll("product").map((name) => name.trim()).filter(Boolean).slice(0, 100);
  const barberName = params.get("barberName")?.trim() || null;
  if ([...services, ...products, barberName ?? ""].some((name) => name.length > 160)) {
    return Response.json({ error: "Nombre inválido" }, { status: 400 });
  }

  const config = await getPointsConfiguration();
  const matches: PointMatch[] = [
    ...services.map((name) => {
      const rule = findPointRuleForService(name, config.rules, "SERVICE", { name: barberName });
      return { kind: "SERVICE" as const, name, ruleId: rule?.id ?? null, slug: rule?.slug ?? null, points: rule?.points ?? 0 };
    }),
    ...products.map((name) => {
      const rule = findPointRuleForService(name, config.rules, "PRODUCT");
      return { kind: "PRODUCT" as const, name, ruleId: rule?.id ?? null, slug: rule?.slug ?? null, points: rule?.points ?? 0 };
    }),
  ];

  return Response.json(
    { matches, updatedAt: new Date().toISOString() },
    { headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } },
  );
}

export async function POST(request: Request) {
  if (unauthorized(request)) return Response.json({ error: "No autorizado" }, { status: 401 });
  let payload: IncomingService;
  try { payload = await request.json() as IncomingService; } catch { return Response.json({ error: "JSON inválido" }, { status: 400 }); }
  if (!payload?.saleId || !/^sale_[a-f0-9-]{36}$/.test(payload.saleId) || !["CONFIRMED", "CANCELLED"].includes(payload.status)) return Response.json({ error: "Evento de servicio inválido" }, { status: 400 });
  // Los eventos de prueba nunca generan historial ni puntos.
  if (payload.testOnly) return Response.json({ ok: true, testOnly: true }, { headers: { "cache-control": "no-store" } });

  const user = payload.clubMemberId
    ? await db.user.findFirst({ where: { id: payload.clubMemberId, role: "CUSTOMER", active: true } })
    : payload.email
      ? await db.user.findFirst({ where: { email: payload.email.trim().toLowerCase(), role: "CUSTOMER", active: true } })
      : null;
  if (!user) return Response.json({ error: "Socio de Kairos Club no encontrado" }, { status: 404 });

  if (payload.status === "CANCELLED") {
    const deleted = await db.serviceHistory.deleteMany({
      where: { userId: user.id, sourceSaleId: { startsWith: `${payload.saleId}:` } },
    });
    await syncServiceHistoryPoints(user.id);
    return Response.json({ ok: true, userId: user.id, deletedCount: deleted.count }, { headers: { "cache-control": "no-store" } });
  }

  const services = Array.isArray(payload.services) ? payload.services : [];
  if (!payload.operationalDate || !payload.branchId || !payload.branchName || (payload.services !== undefined && !Array.isArray(payload.services)) || (!services.length && !payload.product)) {
    return Response.json({ error: "Evento de servicio inválido" }, { status: 400 });
  }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(payload.operationalDate) ||
    services.some((service) => !service.name?.trim() || !Number.isInteger(service.quantity ?? 1) || (service.quantity ?? 1) < 1) ||
    (payload.product && (!payload.product.name?.trim() || !Number.isInteger(payload.product.quantity ?? 1) || (payload.product.quantity ?? 1) < 1))
  ) return Response.json({ error: "Datos de servicio inválidos" }, { status: 400 });

  const eventDate = payload.createdAt ? new Date(payload.createdAt) : null;
  const performedTime = eventDate && !Number.isNaN(eventDate.getTime()) ? eventDate.toISOString().slice(11, 19) : null;
  const base = {
    userId: user.id,
    confirmedByCajaAt: new Date(),
    transactionNumber: payload.transactionNumber?.trim().slice(0, 80) || null,
    branchId: payload.branchId.slice(0, 100),
    branchName: payload.branchName.trim().slice(0, 160),
    barberName: payload.barberName?.trim().slice(0, 160) || null,
    performedAt: new Date(`${payload.operationalDate}T00:00:00.000Z`),
    performedTime,
    paymentMethod: payload.paymentMethod?.trim().slice(0, 60) || null,
  };
  const rows = [
    ...services.map((service, index) => ({
      ...base,
      sourceSaleId: `${payload.saleId}:${index}`,
      serviceName: service.name.trim().slice(0, 160),
      kind: "SERVICE",
      quantity: service.quantity ?? 1,
      productName: null,
      productQuantity: 0,
    })),
    ...(payload.product?.name ? [{
      ...base,
      sourceSaleId: `${payload.saleId}:product`,
      serviceName: payload.product.name.trim().slice(0, 160),
      kind: "PRODUCT",
      quantity: payload.product.quantity ?? 1,
      productName: payload.product.name.trim().slice(0, 160),
      productQuantity: payload.product.quantity ?? 1,
    }] : []),
  ];

  const incomingIds = rows.map((row) => row.sourceSaleId);
  const existing = await db.serviceHistory.findMany({
    where: { sourceSaleId: { startsWith: `${payload.saleId}:` } },
    select: { userId: true },
  });
  if (existing.some((record) => record.userId !== user.id)) {
    return Response.json({ error: "La venta ya pertenece a otro socio" }, { status: 409 });
  }
  await db.$transaction([
    db.serviceHistory.deleteMany({ where: { userId: user.id, sourceSaleId: { startsWith: `${payload.saleId}:`, notIn: incomingIds } } }),
    ...rows.map((row) => db.serviceHistory.upsert({
      where: { sourceSaleId: row.sourceSaleId },
      create: row,
      update: row,
    })),
  ]);
  await syncServiceHistoryPoints(user.id);
  return Response.json({ ok: true, userId: user.id, serviceCount: rows.reduce((total, row) => total + row.quantity, 0) }, { headers: { "cache-control": "no-store" } });
}
