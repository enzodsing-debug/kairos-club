import { db } from "./db";
import { defaultCatalog, defaultService, effectiveServicePriceMinor } from "./service-catalog";

export function publicBranches() {
  return db.branch.findMany({ where: { active: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }] });
}
export function branchOptions() {
  return db.branch.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { displayOrder: "asc" } });
}
export function publicCatalog() {
  return db.category.findMany({
    where: { services: { some: { active: true } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: { services: { where: { active: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: { branches: { where: { active: true, branch: { active: true } }, select: { branchId: true, priceMinor: true } } } } }
  }).then((categories) => categories.length ? categories.map((category) => ({\n    ...category,\n    services: category.services.map((service) => ({\n      ...service,\n      branches: service.branches.map((branch) => ({ ...branch, priceMinor: effectiveServicePriceMinor(service.name, branch.priceMinor) }))\n    }))\n  })) : defaultCatalog());
}
export function publicService(slug: string) {
  return db.service.findUnique({
    where: { slug, active: true },
    include: { category: true, branches: { where: { active: true, branch: { active: true } },
      include: { branch: true }, orderBy: { branch: { displayOrder: "asc" } } } }
  }).then((service) => service ? {\n    ...service,\n    branches: service.branches.map((branch) => ({ ...branch, priceMinor: effectiveServicePriceMinor(service.name, branch.priceMinor) }))\n  } : defaultService(slug));
}
