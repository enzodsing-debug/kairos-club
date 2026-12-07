CREATE TABLE "PointsSettings" (
    "id" TEXT NOT NULL,
    "pointsPerThousand" INTEGER NOT NULL DEFAULT 1,
    "validityMonths" INTEGER NOT NULL DEFAULT 18,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PointsSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PointsServiceRule" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "priceMinor" INTEGER NOT NULL,
    "points" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PointsServiceRule_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PointsServiceRule_slug_key" ON "PointsServiceRule"("slug");

CREATE TABLE "PointsReward" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "pointsCost" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PointsReward_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PointsBonus" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PointsBonus_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PointsCampaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "extraPoints" INTEGER NOT NULL,
    "branchId" TEXT,
    "barberId" TEXT,
    "serviceId" TEXT,
    "weekday" INTEGER,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PointsCampaign_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PointsCampaign_active_startsAt_endsAt_idx" ON "PointsCampaign"("active", "startsAt", "endsAt");

CREATE TABLE "PointsLedger" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "branchId" TEXT,
    "serviceRuleId" TEXT,
    "sourceServiceHistoryId" TEXT,
    "kind" TEXT NOT NULL,
    "pointsDelta" INTEGER NOT NULL,
    "amountMinor" INTEGER,
    "note" TEXT,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PointsLedger_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PointsLedger_sourceServiceHistoryId_key" ON "PointsLedger"("sourceServiceHistoryId");
CREATE INDEX "PointsLedger_userId_createdAt_idx" ON "PointsLedger"("userId", "createdAt");
CREATE INDEX "PointsLedger_userId_expiresAt_idx" ON "PointsLedger"("userId", "expiresAt");

CREATE TABLE "PointsRedemption" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rewardId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reversedAt" TIMESTAMP(3),
    CONSTRAINT "PointsRedemption_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PointsRedemption_userId_createdAt_idx" ON "PointsRedemption"("userId", "createdAt");

ALTER TABLE "PointsCampaign" ADD CONSTRAINT "PointsCampaign_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PointsCampaign" ADD CONSTRAINT "PointsCampaign_barberId_fkey" FOREIGN KEY ("barberId") REFERENCES "Barber"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PointsCampaign" ADD CONSTRAINT "PointsCampaign_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "PointsServiceRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PointsLedger" ADD CONSTRAINT "PointsLedger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PointsLedger" ADD CONSTRAINT "PointsLedger_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PointsLedger" ADD CONSTRAINT "PointsLedger_serviceRuleId_fkey" FOREIGN KEY ("serviceRuleId") REFERENCES "PointsServiceRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PointsRedemption" ADD CONSTRAINT "PointsRedemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PointsRedemption" ADD CONSTRAINT "PointsRedemption_rewardId_fkey" FOREIGN KEY ("rewardId") REFERENCES "PointsReward"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PointsServiceRule" ADD CONSTRAINT "PointsServiceRule_price_valid" CHECK ("priceMinor" >= 0);
ALTER TABLE "PointsServiceRule" ADD CONSTRAINT "PointsServiceRule_points_valid" CHECK ("points" >= 0);
ALTER TABLE "PointsReward" ADD CONSTRAINT "PointsReward_points_valid" CHECK ("pointsCost" > 0);
ALTER TABLE "PointsBonus" ADD CONSTRAINT "PointsBonus_points_valid" CHECK ("points" >= 0);
ALTER TABLE "PointsCampaign" ADD CONSTRAINT "PointsCampaign_points_valid" CHECK ("extraPoints" >= 0);

INSERT INTO "PointsSettings" ("id", "pointsPerThousand", "validityMonths", "updatedAt") VALUES ('main', 1, 18, CURRENT_TIMESTAMP);
INSERT INTO "PointsServiceRule" ("id", "slug", "name", "category", "priceMinor", "points", "displayOrder", "updatedAt") VALUES
  ('points-rule-corte', 'corte', 'Corte', 'Servicios', 2000000, 20, 0, CURRENT_TIMESTAMP),
  ('points-rule-corte-barba', 'corte-barba', 'Corte + barba', 'Servicios', 2300000, 23, 1, CURRENT_TIMESTAMP),
  ('points-rule-barba', 'barba', 'Barba', 'Servicios', 1200000, 12, 2, CURRENT_TIMESTAMP),
  ('points-rule-corte-jubilado', 'corte-jubilado', 'Corte Jubilado', 'Servicios', 1000000, 10, 3, CURRENT_TIMESTAMP),
  ('points-rule-color-comun', 'color-comun', 'Color común', 'Color', 3000000, 30, 3, CURRENT_TIMESTAMP),
  ('points-rule-mechas', 'mechas', 'Mechas', 'Color', 6000000, 60, 4, CURRENT_TIMESTAMP),
  ('points-rule-mechas-premium', 'mechas-premium', 'Mechas premium', 'Color', 7500000, 75, 5, CURRENT_TIMESTAMP),
  ('points-rule-global', 'global', 'Global', 'Color', 7000000, 70, 6, CURRENT_TIMESTAMP),
  ('points-rule-global-premium', 'global-premium', 'Global premium', 'Color', 9000000, 90, 7, CURRENT_TIMESTAMP),
  ('points-rule-alisado-corte', 'alisado-corte', 'Alisado + corte', 'Combos', 4000000, 40, 8, CURRENT_TIMESTAMP),
  ('points-rule-cera', 'cera', 'Cera', 'Productos', 2100000, 21, 9, CURRENT_TIMESTAMP),
  ('points-rule-polvo', 'polvo-texturizador', 'Polvo texturizador', 'Productos', 1200000, 12, 10, CURRENT_TIMESTAMP);
INSERT INTO "PointsReward" ("id", "name", "description", "pointsCost", "displayOrder", "updatedAt") VALUES
  ('points-reward-60', '25% OFF en barba', 'Descuento exclusivo en el servicio de barba.', 60, 0, CURRENT_TIMESTAMP),
  ('points-reward-100', '50% OFF en polvo texturizador', 'Mitad de precio en polvo texturizador.', 100, 1, CURRENT_TIMESTAMP),
  ('points-reward-150', '25% OFF en corte + barba', 'Descuento sobre el combo corte + barba.', 150, 2, CURRENT_TIMESTAMP),
  ('points-reward-200', '50% OFF en corte', 'Mitad de precio en un corte.', 200, 3, CURRENT_TIMESTAMP),
  ('points-reward-220', 'Polvo texturizador gratis', 'Un producto sin cargo.', 220, 4, CURRENT_TIMESTAMP),
  ('points-reward-250', 'Cera gratis', 'Una cera sin cargo.', 250, 5, CURRENT_TIMESTAMP),
  ('points-reward-300', 'Corte gratis', 'Un corte sin cargo.', 300, 6, CURRENT_TIMESTAMP),
  ('points-reward-400', 'Corte + barba gratis', 'El combo completo sin cargo.', 400, 7, CURRENT_TIMESTAMP),
  ('points-reward-450', 'Kit de styling', 'Cera + polvo texturizador.', 450, 8, CURRENT_TIMESTAMP),
  ('points-reward-500', '50% OFF en alisado + corte', 'Mitad de precio en el combo.', 500, 9, CURRENT_TIMESTAMP),
  ('points-reward-600', '50% OFF en mechas o global estándar', 'Elegí una de las dos opciones estándar.', 600, 10, CURRENT_TIMESTAMP),
  ('points-reward-800', 'Experiencia Kairos', 'Corte + barba + cera + polvo texturizador.', 800, 11, CURRENT_TIMESTAMP);
INSERT INTO "PointsBonus" ("id", "action", "points", "displayOrder", "updatedAt") VALUES
  ('points-bonus-first', 'Primer servicio como miembro', 10, 0, CURRENT_TIMESTAMP),
  ('points-bonus-referral', 'Referir a un nuevo cliente que realiza un corte', 20, 1, CURRENT_TIMESTAMP),
  ('points-bonus-streak', 'Completar 3 visitas en 30 días', 10, 2, CURRENT_TIMESTAMP),
  ('points-bonus-birthday', 'Realizar un servicio durante su cumpleaños', 20, 3, CURRENT_TIMESTAMP),
  ('points-bonus-hours', 'Cortarse en horarios seleccionados', 5, 4, CURRENT_TIMESTAMP),
  ('points-bonus-campaign', 'Campañas especiales / puntos dobles', 0, 5, CURRENT_TIMESTAMP);
