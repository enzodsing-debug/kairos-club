ALTER TABLE "User" ADD COLUMN "memberSyncState" "BookingSyncState" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "User" ADD COLUMN "memberSyncedAt" TIMESTAMP(3);
