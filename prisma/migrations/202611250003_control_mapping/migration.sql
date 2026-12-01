ALTER TABLE "Branch" ADD COLUMN "controlId" TEXT;
ALTER TABLE "Barber" ADD COLUMN "controlId" TEXT;
CREATE UNIQUE INDEX "Branch_controlId_key" ON "Branch"("controlId");
CREATE UNIQUE INDEX "Barber_controlId_key" ON "Barber"("controlId");
