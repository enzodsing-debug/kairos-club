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
      include: { branches: { where: { active: true, branch: { active: true } }, select: { branchId: true, priceMinor: true, branch: { select: { slug: true } } } } } } }
  }).then((categories) => categories.length ? categories.map((category) => ({
    ...category,
    services: category.services.map((service) => ({
      ...service,
      branches: service.branches.map((branch) => ({ ...branch, priceMinor: effectiveServicePriceMinor(service.name, branch.priceMinor, branch.branch.slug ?? branch.branchId) }))
    }))
  })) : defaultCatalog());
}
export function publicService(slug: string) {
  return db.service.findUnique({
    where: { slug, active: true },
    include: { category: true, branches: { where: { active: true, branch: { active: true } },
      include: { branch: true }, orderBy: { branch: { displayOrder: "asc" } } } }
  }).then((service) => service ? {
    ...service,
    branches: service.branches.map((branch) => ({ ...branch, priceMinor: effectiveServicePriceMinor(service.name, branch.priceMinor, branch.branch.slug ?? branch.branchId) }))
  } : defaultService(slug));
}


export const publicProducts = [
  { slug: "cera-hairssime-final-fx", name: "Cera Hairssime Final FX", description: "Cera modeladora de acabado mate, textura, volumen y definición.", group: "Ceras y styling", priceMinor: 2_100_000, points: 21, imageUrl: "/products/product-01.jpg" },
  { slug: "cera-the-hunter-white-clay", name: "Cera The Hunter", description: "Fuerte fijación y acabado natural.", group: "Ceras y styling", priceMinor: 2_200_000, points: 22, imageUrl: "/products/product-02.jpg" },
  { slug: "cera-the-hunter-indian-brown-stone", name: "Cera The Hunter", description: "Texturizante de alta fijación y efecto mate.", group: "Ceras y styling", priceMinor: 2_200_000, points: 22, imageUrl: "/products/product-03.jpg" },
  { slug: "cera-the-hunter-medium-forming-paste", name: "Cera The Hunter", description: "Fijación media y acabado semi mate.", group: "Ceras y styling", priceMinor: 2_200_000, points: 22, imageUrl: "/products/product-04.jpg" },
  { slug: "cera-the-hunter-matte-fiber-pomade", name: "Cera The Hunter", description: "Alta fijación, acabado mate con ingredientes naturales.", group: "Ceras y styling", priceMinor: 2_200_000, points: 22, imageUrl: "/products/product-05.jpg" },
  { slug: "cera-the-hunter-organic-menthol", name: "Cera The Hunter", description: "Organic Menthol.", group: "Ceras y styling", priceMinor: 2_200_000, points: 22, imageUrl: "/products/product-06.jpg" },
  { slug: "cera-the-hunter-sheen-crystal-wax", name: "Cera The Hunter", description: "Alta fijación y brillo medio, 100% natural.", group: "Ceras y styling", priceMinor: 2_200_000, points: 22, imageUrl: "/products/product-07.jpg" },
  { slug: "polvo-texturizador-vousy", name: "Polvo texturizador Vousy", description: "Volumen inmediato y acabado mate.", group: "Ceras y styling", priceMinor: 1_200_000, points: 12, imageUrl: "/products/product-08.jpg" },
  { slug: "shampoo-matizador-novalook", name: "Shampoo matizador Novalook", description: "Shampoo matizador para mantener el tono del cabello.", group: "Cabello", priceMinor: 850_000, points: 9, imageUrl: "/products/product-09.jpg" },
  { slug: "shampoo-vousy-cabello-barba", name: "Shampoo Vousy cabello y barba", description: "Limpieza profunda para uso diario, sin resecar.", group: "Cabello", priceMinor: 1_200_000, points: 12, imageUrl: "/products/product-10.jpg" },
  { slug: "aceite-barba-melon", name: "Aceite para barba Melon Beard Oil", description: "Aceite para nutrir y cuidar la barba.", group: "Barba", priceMinor: 800_000, points: 8, imageUrl: "/products/product-11.jpg" }
] as const;
