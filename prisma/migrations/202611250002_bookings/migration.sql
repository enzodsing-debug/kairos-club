CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED');
CREATE TABLE "Booking" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "branchId" TEXT NOT NULL,
  "barberId" TEXT NOT NULL,
  "localDate" DATE NOT NULL,
  "startMinutes" INTEGER NOT NULL,
  "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "cancelledAt" TIMESTAMP(3),
  CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Booking_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Booking_barberId_fkey" FOREIGN KEY ("barberId") REFERENCES "Barber"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Booking_startMinutes_check" CHECK ("startMinutes" >= 0 AND "startMinutes" < 1440)
);
CREATE INDEX "Booking_barberId_localDate_status_idx" ON "Booking"("barberId", "localDate", "status");
CREATE INDEX "Booking_userId_localDate_idx" ON "Booking"("userId", "localDate");
CREATE UNIQUE INDEX "Booking_active_slot_key" ON "Booking"("barberId", "localDate", "startMinutes") WHERE "status" = 'CONFIRMED';
