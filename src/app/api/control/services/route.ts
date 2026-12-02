import { env } from "cloudflare:workers";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

type IncomingService = { saleId: string; clubMemberId?: string; email?: string; operationalDate: string; branchId: string; branchName: string; barberName?: string; services: Array<{ name: string; quantity?: number }>; status: "CONFIRMED" };

function unauthorized(request: Request) {
  const secret = (env as unknown as Record<string, unknown>).KAIROS_CLUB_SYNC_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  return typeof secret !== "string" || secret.length < 32 || !authorization.startsWith("Bearer ") || authorization.slice(7) !== secret;
}

export async function POST(request: Request) {
  if (unauthorized(request)) return Response.json({ error: "No autorizado" }, { status: 401 });
  let payload: IncomingService;
  try { payload = await request.json() as IncomingService; } catch { return Response.json({ error: "JSON inválido" }, { status: 400 }); }
  if (!payload?.saleId || !payload.operationalDate || !payload.branchId || !payload.branchName || payload.status !== "CONFIRMED" || !Array.isArray(payload.services) || !payload.services.length) return Response.json({ error: "Evento de servicio inválido" }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.operationalDate) || payload.services.some((service) => !service.name?.trim() || !Number.isInteger(service.quantity ?? 1) || (service.quantity ?? 1) < 1 || (service.quantity ?? 1) > 20)) return Response.json({ error: "Datos de servicio inválidos" }, { status: 400 });
  const user = payload.clubMemberId ? await db.user.findFirst({ where: { id: payload.clubMemberId, role: "CUSTOMER", active: true } }) : payload.email ? await db.user.findFirst({ where: { email: payload.email.trim().toLowerCase(), role: "CUSTOMER", active: true } }) : null;
  if (!user) return Response.json({ error: "Socio de Kairos Club no encontrado" }, { status: 404 });
  const rows = payload.services.map((service, index) => ({
    userId: user.id,
    sourceSaleId: `${payload.saleId}:${index}`,
    serviceName: service.name.trim().slice(0, 160),
    quantity: service.quantity ?? 1,
    branchId: payload.branchId.slice(0, 100),
    branchName: payload.branchName.trim().slice(0, 160),
    barberName: payload.barberName?.trim().slice(0, 160) || null,
    performedAt: new Date(`${payload.operationalDate}T00:00:00.000Z`),
  }));
  await db.$transaction(rows.map((row) => db.serviceHistory.upsert({ where: { sourceSaleId: row.sourceSaleId }, create: row, update: row })));
  return Response.json({ ok: true, userId: user.id, serviceCount: rows.reduce((total, row) => total + row.quantity, 0) }, { headers: { "cache-control": "no-store" } });
}
