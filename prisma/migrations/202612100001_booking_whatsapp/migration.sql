ALTER TYPE "BookingStatus" ADD VALUE 'PENDING_PAYMENT';
ALTER TYPE "BookingStatus" ADD VALUE 'EXPIRED';

ALTER TABLE "Booking"
  ADD COLUMN "serviceId" TEXT,
  ADD COLUMN "serviceName" TEXT,
  ADD COLUMN "amountMinor" INTEGER,
  ADD COLUMN "depositMinor" INTEGER,
  ADD COLUMN "expiresAt" TIMESTAMP(3);

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Booking_serviceId_idx" ON "Booking"("serviceId");
DROP INDEX "Booking_active_slot_key";
CREATE UNIQUE INDEX "Booking_active_slot_key" ON "Booking"("barberId", "localDate", "startMinutes") WHERE "status" IN ('PENDING_PAYMENT', 'CONFIRMED');
