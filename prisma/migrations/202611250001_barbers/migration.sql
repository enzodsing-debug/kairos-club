CREATE TABLE "Barber" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "bio" TEXT,
  "photoUrl" TEXT,
  "specialties" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "portfolioUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "branchId" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT false,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "Barber_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "Profile" ADD COLUMN "favoriteBarberId" TEXT;
CREATE UNIQUE INDEX "Barber_slug_key" ON "Barber"("slug");
CREATE INDEX "Barber_branchId_active_displayOrder_idx" ON "Barber"("branchId", "active", "displayOrder");
CREATE INDEX "Profile_favoriteBarberId_idx" ON "Profile"("favoriteBarberId");
ALTER TABLE "Barber" ADD CONSTRAINT "Barber_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_favoriteBarberId_fkey" FOREIGN KEY ("favoriteBarberId") REFERENCES "Barber"("id") ON DELETE SET NULL ON UPDATE CASCADE;
