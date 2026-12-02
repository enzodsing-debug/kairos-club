ALTER TABLE "ServiceHistory" ADD COLUMN "transactionNumber" TEXT;
ALTER TABLE "ServiceHistory" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'SERVICE';
ALTER TABLE "ServiceHistory" ADD COLUMN "performedTime" TEXT;
ALTER TABLE "ServiceHistory" ADD COLUMN "productName" TEXT;
ALTER TABLE "ServiceHistory" ADD COLUMN "productQuantity" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ServiceHistory" ADD COLUMN "paymentMethod" TEXT;
