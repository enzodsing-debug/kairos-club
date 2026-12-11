DROP INDEX IF EXISTS "Booking_active_slot_key";
CREATE UNIQUE INDEX "Booking_active_slot_key" ON "Booking"("barberId", "localDate", "startMinutes") WHERE "status" IN ('PENDING_PAYMENT', 'CONFIRMED');
