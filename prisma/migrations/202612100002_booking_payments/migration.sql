ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'HOLD';

CREATE TABLE "BookingPayment" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'MERCADO_PAGO',
  "providerOrderId" TEXT,
  "providerPaymentId" TEXT,
  "idempotencyKey" TEXT NOT NULL,
  "amountMinor" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'ARS',
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "checkoutUrl" TEXT,
  "failureReason" TEXT,
  "approvedAt" TIMESTAMP(3),
  "lastWebhookAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BookingPayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BookingPayment_providerOrderId_key" ON "BookingPayment"("providerOrderId");
CREATE UNIQUE INDEX "BookingPayment_providerPaymentId_key" ON "BookingPayment"("providerPaymentId");
CREATE UNIQUE INDEX "BookingPayment_idempotencyKey_key" ON "BookingPayment"("idempotencyKey");
CREATE INDEX "BookingPayment_bookingId_status_idx" ON "BookingPayment"("bookingId", "status");

ALTER TABLE "BookingPayment"
  ADD CONSTRAINT "BookingPayment_bookingId_fkey"
  FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
