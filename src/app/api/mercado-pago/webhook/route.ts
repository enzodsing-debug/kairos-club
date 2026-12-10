import { db } from "@/lib/db";
import { syncBooking } from "@/lib/control-sync";
import {
  fetchMercadoPagoOrder,
  orderPaymentId,
  orderPaymentStatus,
  verifyMercadoPagoSignature
} from "@/lib/mercado-pago";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const dataId = url.searchParams.get("data.id") ?? url.searchParams.get("data_id");
  const signature = request.headers.get("x-signature");
  const requestId = request.headers.get("x-request-id");

  if (!dataId || !verifyMercadoPagoSignature({ signature, requestId, dataId })) {
    return Response.json({ error: "Firma de webhook inválida." }, { status: 401 });
  }

  let order: Record<string, unknown>;
  try {
    order = await fetchMercadoPagoOrder(dataId) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "No se pudo consultar la orden." }, { status: 502 });
  }

  const payment = await db.bookingPayment.findUnique({ where: { providerOrderId: dataId } });
  if (!payment) return Response.json({ received: true });

  const nextStatus = orderPaymentStatus(order);
  const providerPaymentId = orderPaymentId(order);
  const now = new Date();
  const result = await db.$transaction(async (tx) => {
    const current = await tx.bookingPayment.findUnique({ where: { id: payment.id } });
    if (!current) return { transitionedToPaid: false };
    if (current.status === "PAID") return { transitionedToPaid: false };

    await tx.bookingPayment.update({
      where: { id: current.id },
      data: {
        status: nextStatus,
        providerPaymentId,
        lastWebhookAt: now,
        approvedAt: nextStatus === "PAID" ? now : current.approvedAt,
        failureReason: nextStatus === "FAILED" ? String(order.status ?? "Mercado Pago rechazó la orden") : null
      }
    });

    if (nextStatus === "PAID") {
      const booking = await tx.booking.updateMany({
        where: { id: current.bookingId, status: { in: ["HOLD", "CONFIRMED"] } },
        data: { status: "CONFIRMED", paymentStatus: "PAID", holdUntil: null, confirmedAt: now, syncState: "PENDING", syncedAt: null }
      });
      return { transitionedToPaid: booking.count > 0 };
    }

    if (nextStatus === "FAILED") {
      await tx.booking.updateMany({
        where: { id: current.bookingId, status: "HOLD" },
        data: { status: "CANCELLED", paymentStatus: "FAILED", cancelledAt: now }
      });
    }

    return { transitionedToPaid: false };
  });

  if (result.transitionedToPaid) {
    await syncBooking(payment.bookingId);
  }

  return Response.json({ received: true });
}
