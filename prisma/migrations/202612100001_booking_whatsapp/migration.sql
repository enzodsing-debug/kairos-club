DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = '"BookingStatus"'::regtype AND enumlabel = 'PENDING_PAYMENT') THEN
    ALTER TYPE "BookingStatus" ADD VALUE 'PENDING_PAYMENT';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = '"BookingStatus"'::regtype AND enumlabel = 'EXPIRED') THEN
    ALTER TYPE "BookingStatus" ADD VALUE 'EXPIRED';
  END IF;
END $$;

ALTER TABLE "Booking"
  ADD COLUMN IF NOT EXISTS "serviceId" TEXT,
  ADD COLUMN IF NOT EXISTS "serviceName" TEXT,
  ADD COLUMN IF NOT EXISTS "amountMinor" INTEGER,
  ADD COLUMN IF NOT EXISTS "depositMinor" INTEGER,
  ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Booking_serviceId_fkey') THEN
    ALTER TABLE "Booking"
      ADD CONSTRAINT "Booking_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "Booking_serviceId_idx" ON "Booking"("serviceId");
DROP INDEX IF EXISTS "Booking_active_slot_key";
CREATE UNIQUE INDEX "Booking_active_slot_key" ON "Booking"("barberId", "localDate", "startMinutes") WHERE "status" = 'CONFIRMED';
