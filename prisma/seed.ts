import { hashPassword } from "../src/lib/credentials";
import { db } from "../src/lib/db";
import { demoBranches, demoCategories } from "./demo-data";
import { serviceDefinitions } from "../src/lib/service-catalog";

async function seed() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (process.env.NODE_ENV === "production" || process.env.KAIROS_SEED_DEMO !== "1" ||
      !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !/^\/kairos_club(?:_test)?$/.test(url.pathname)) {
    throw new Error("Los datos de demo solo se cargan en una base local Kairos Club habilitada explícitamente.");
  }
  const demoPassword = "KairosDemo-2026!";
  const [customerHash, adminHash] = await Promise.all([hashPassword(demoPassword), hashPassword(demoPassword)]);
  await db.$transaction(async (tx) => {
    const branches = await Promise.all(demoBranches.map((branch, displayOrder) => tx.branch.upsert({
      where: { slug: branch.slug }, update: {}, create: { ...branch, active: true, displayOrder }
    })));
    for (const [displayOrder, item] of demoCategories.entries()) {
      const category = await tx.category.upsert({ where: { slug: item.slug }, update: {}, create: {
        slug: item.slug, name: item.name, displayOrder
      } });
      for (const [index, [slug, name]] of item.services.entries()) {
        const definition = serviceDefinitions.find((service) => service.slug === slug);
        const service = await tx.service.upsert({ where: { slug }, update: {
          name, categoryId: category.id, active: true, bookingAvailable: false, displayOrder: index
        }, create: { slug, name, categoryId: category.id, active: true, bookingAvailable: false, displayOrder: index } });
        if (definition) {
          await Promise.all(branches.map((branch) => tx.branchService.upsert({
            where: { serviceId_branchId: { serviceId: service.id, branchId: branch.id } },
            create: { serviceId: service.id, branchId: branch.id, active: true, priceMinor: definition.priceMinor, bookingEnabled: false },
            update: { active: true, priceMinor: definition.priceMinor, bookingEnabled: false }
          })));
        }
      }
    }
    await tx.user.upsert({ where: { email: "cliente@kairos.test" }, update: {}, create: {
      email: "cliente@kairos.test", demo: true, passwordHash: customerHash, profile: { create: {
        firstName: "Alex", lastName: "Demo", preferredBranchId: branches[0].id,
        legalVersion: "desarrollo-v1", legalAcceptedAt: new Date()
      } }
    } });
    await tx.user.upsert({ where: { email: "admin@kairos.test" }, update: {}, create: {
      email: "admin@kairos.test", role: "ADMIN", demo: true, passwordHash: adminHash
    } });
  });
}
seed().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
