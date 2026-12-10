-- Smart reservation campaigns remain disabled until commercial/payment configuration is complete.
CREATE TABLE "BookingCampaign" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "startsOn" DATE NOT NULL,
  "endsOn" DATE NOT NULL,
  "timezone" TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
  "startMinutes" INTEGER NOT NULL,
  "endMinutes" INTEGER NOT NULL,
  "basePriceMinor" INTEGER,
  "reservationFeeMinor" INTEGER,
  "depositMinor" INTEGER,
  "retentionMinutes" INTEGER NOT NULL DEFAULT 10,
  "publicEnabled" BOOLEAN NOT NULL DEFAULT false,
  "serviceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BookingCampaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BookingProfessionalRule" (
  "id" TEXT NOT NULL,
  "campaignId" TEXT NOT NULL,
  "barberId" TEXT NOT NULL,
  "durationMinutes" INTEGER NOT NULL,
  "reservableSlots" INTEGER NOT NULL,
  "walkInSlots" INTEGER NOT NULL DEFAULT 0,
  "priority" INTEGER NOT NULL DEFAULT 1,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "lastAutoAssignedAt" TIMESTAMP(3),
  CONSTRAINT "BookingProfessionalRule_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Booking"
  ADD COLUMN "campaignId" TEXT,
  ADD COLUMN "serviceId" TEXT,
  ADD COLUMN "durationMinutes" INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN "assignmentMode" TEXT NOT NULL DEFAULT 'EXPLICIT',
  ADD COLUMN "priceBaseMinor" INTEGER,
  ADD COLUMN "reservationFeeMinor" INTEGER,
  ADD COLUMN "depositMinor" INTEGER,
  ADD COLUMN "totalPriceMinor" INTEGER,
  ADD COLUMN "balanceMinor" INTEGER,
  ADD COLUMN "paymentStatus" TEXT NOT NULL DEFAULT 'NOT_REQUIRED',
  ADD COLUMN "paymentReference" TEXT,
  ADD COLUMN "holdUntil" TIMESTAMP(3),
  ADD COLUMN "attendanceStatus" TEXT NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "confirmedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "BookingCampaign_slug_key" ON "BookingCampaign"("slug");
CREATE INDEX "BookingCampaign_startsOn_endsOn_publicEnabled_idx" ON "BookingCampaign"("startsOn", "endsOn", "publicEnabled");
CREATE UNIQUE INDEX "BookingProfessionalRule_campaignId_barberId_key" ON "BookingProfessionalRule"("campaignId", "barberId");
CREATE INDEX "BookingProfessionalRule_campaignId_enabled_priority_idx" ON "BookingProfessionalRule"("campaignId", "enabled", "priority");
CREATE INDEX "Booking_campaignId_localDate_status_idx" ON "Booking"("campaignId", "localDate", "status");
CREATE INDEX "Booking_holdUntil_status_idx" ON "Booking"("holdUntil", "status");

ALTER TABLE "BookingCampaign"
  ADD CONSTRAINT "BookingCampaign_serviceId_fkey"
  FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "BookingProfessionalRule"
  ADD CONSTRAINT "BookingProfessionalRule_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "BookingCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "BookingProfessionalRule_barberId_fkey"
  FOREIGN KEY ("barberId") REFERENCES "Barber"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_campaignId_fkey"
  FOREIGN KEY ("campaignId") REFERENCES "BookingCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "Booking_serviceId_fkey"
  FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE SET NULL ON UPDATE CASCADE;
