import crypto from "node:crypto";

const apiUrl = "https://api.mercadopago.com";

export function mercadoPagoConfigured() {
  return Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN && process.env.MERCADO_PAGO_WEBHOOK_SECRET && process.env.APP_URL);
}

function appUrl() {
  const value = process.env.APP_URL;
  if (!value) throw new Error("APP_URL no está configurada");
  const url = new URL(value);
  if (url.protocol !== "https:" && process.env.NODE_ENV === "production") throw new Error("APP_URL debe usar HTTPS en producción");
  return url.toString().replace(/\/$/, "");
}

function money(minor: number) {
  return (minor / 100).toFixed(2);
}

async function mercadoPagoFetch(path: string, init?: RequestInit) {
  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  if (!accessToken) throw new Error("MERCADO_PAGO_ACCESS_TOKEN no está configurado");
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json", ...(init?.headers ?? {}) }
  });
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok) throw new Error(`Mercado Pago respondió ${response.status}: ${String(body?.message ?? "error desconocido")}`);
  return body;
}

export async function createMercadoPagoOrder(input: {
  bookingId: string;
  amountMinor: number;
  title: string;
  payer: { email: string; firstName: string; lastName: string };
  idempotencyKey: string;
}) {
  if (input.amountMinor <= 0) throw new Error("El importe de la seña debe ser mayor a cero.");
  const base = appUrl();
  const body = {
    type: "online",
    total_amount: money(input.amountMinor),
    external_reference: input.bookingId,
    processing_mode: "manual",
    capture_mode: "automatic_async",
    payer: {
      email: input.payer.email,
      first_name: input.payer.firstName,
      last_name: input.payer.lastName
    },
    items: [{ title: input.title, quantity: 1, unit_price: money(input.amountMinor) }],
    config: {
      online: {
        callback_url: `${base}/turnos/pago?booking=${encodeURIComponent(input.bookingId)}`,
        success_url: `${base}/turnos/pago?estado=exito&booking=${encodeURIComponent(input.bookingId)}`,
        failure_url: `${base}/turnos/pago?estado=fallido&booking=${encodeURIComponent(input.bookingId)}`,
        pending_url: `${base}/turnos/pago?estado=pendiente&booking=${encodeURIComponent(input.bookingId)}`,
        auto_return: "approved"
      }
    }
  };
  const result = await mercadoPagoFetch("/v1/orders", {
    method: "POST",
    headers: { "X-Idempotency-Key": input.idempotencyKey },
    body: JSON.stringify(body)
  });
  const orderId = typeof result?.id === "string" ? result.id : null;
  const checkoutUrl = typeof result?.checkout_url === "string" ? result.checkout_url : null;
  if (!orderId || !checkoutUrl) throw new Error("Mercado Pago no devolvió una URL de checkout válida.");
  return { orderId, checkoutUrl, status: String(result?.status ?? "created") };
}

export async function fetchMercadoPagoOrder(orderId: string) {
  return mercadoPagoFetch(`/v1/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
}

export function verifyMercadoPagoSignature(input: {
  signature: string | null;
  requestId: string | null;
  dataId: string | null;
}) {
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
  if (!secret || !input.signature || !input.dataId) return false;
  const parts = Object.fromEntries(input.signature.split(",").map((part) => {
    const [key, ...value] = part.split("=");
    return [key, value.join("=")];
  }));
  if (!parts.ts || !parts.v1) return false;
  const manifest = [
    `id:${input.dataId}`,
    input.requestId ? `request-id:${input.requestId}` : "",
    `ts:${parts.ts}`
  ].filter(Boolean).join(";");
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  const actual = Buffer.from(parts.v1, "utf8");
  const calculated = Buffer.from(expected, "utf8");
  return actual.length === calculated.length && crypto.timingSafeEqual(actual, calculated);
}

export function orderPaymentStatus(order: Record<string, unknown>) {
  const status = String(order.status ?? "").toLowerCase();
  if (["processed", "accredited", "approved"].includes(status)) return "PAID";
  if (["canceled", "cancelled", "rejected", "expired"].includes(status)) return "FAILED";
  return "PENDING";
}

export function orderPaymentId(order: Record<string, unknown>) {
  const transactions = order.transactions as { payments?: Array<{ id?: string | number }> } | undefined;
  const id = transactions?.payments?.[0]?.id;
  return id === undefined ? null : String(id);
}
