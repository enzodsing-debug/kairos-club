CREATE TABLE "ServiceHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sourceSaleId" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "branchId" TEXT NOT NULL,
    "branchName" TEXT NOT NULL,
    "barberName" TEXT,
    "performedAt" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ServiceHistory_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ServiceHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ServiceHistory_sourceSaleId_key" ON "ServiceHistory"("sourceSaleId");
CREATE INDEX "ServiceHistory_userId_performedAt_idx" ON "ServiceHistory"("userId", "performedAt");
