import { db } from "../src/lib/db";
import { serviceDefinitions } from "../src/lib/service-catalog";

// Datos confirmados por Kairos Caja y por el material entregado por el dueño.
const barbers = [
  ["santi-kairos", "Santi Kairos", "/barberos/santi-kairos-hd.jpg", "bar-lt-santi-kairos"],
  ["santi", "Santi Paiva", "/barberos/santi-paiva.jpg", "bar_eefedc2b-d9b8-403c-8353-9c08fee06bbd"],
  ["lucas", "Lucas", "/barberos/lucas.jpg", "bar-lt-lucas"],
  ["agustin", "Agustín", "/barberos/agustin.jpg", "bar-lt-agus"],
  ["brian", "Brian", "/barberos/brian.jpg", "bar-lt-brian"],
  ["gonza", "Gonza", "/barberos/gonza.jpg", "bar-lt-gonza"]
] as const;

const pachecoOneBarbers = [
  ["santi-kairos", "Santi Kairos", "/barberos/santi-kairos-hd.jpg", "bar-p1-santi-kairos"],
  ["santi", "Santi Paiva", "/barberos/santi-paiva.jpg", "bar_86b25c3b-2a51-4161-8fb0-dd6e00424013"],
  ["carlos", "Carlos", "/barberos/pacheco-carlos.jpg", "bar-p1-carlos"],
  ["juampi", "Juampi", "/barberos/pacheco-juampi.jpg", "bar-p1-juampi"],
  ["agus", "Agus", "/barberos/pacheco-agus.jpg", "bar-p1-agus"],
  ["benja", "Nico", "/barberos/pacheco1-benja.jpg", "bar-p1-benja"],
  ["lauti", "Lauti", "/barberos/pacheco-lauti.png", "bar_3cf0e683-4a05-4e55-96f3-5cef07b50ab4"]
] as const;

const pachecoTwoBarbers = [
  ["santi-kairos", "Santi Kairos", "/barberos/santi-kairos-hd.jpg", "bar-p2-santi-kairos"],
  ["santi", "Santi Paiva", "/barberos/santi-paiva.jpg", "bar_b96cd556-b0eb-4caa-a846-174ac1994527"],
  ["joaquin", "Joaquín", "/barberos/pacheco2-joaquin.png", "bar-p2-joaquin"],
  ["roman", "Román", "/barberos/pacheco2-roman.jpg", "bar-p2-roman"],
  ["benja", "Benja", "/barberos/pacheco2-benja.png", "bar_0786a73c-2b93-40bb-bc2e-af03cc302967"]
] as const;

async function main() {
  const pachecoBranches = new Map<string, string>();
  for (const [slug, name, address, displayOrder] of [
    ["pacheco-1", "Kairos Pacheco 1", "Hipólito Yrigoyen 443, General Pacheco", 1],
    ["pacheco-2", "Kairos Pacheco 2", "Hipólito Yrigoyen 397, General Pacheco", 2]
  ] as const) {
    const branch = await db.branch.upsert({ where: { slug }, create: { slug, controlId: slug, name, address, phone: "1141753786", active: true, displayOrder },
      update: { controlId: slug, name, address, phone: "1141753786", active: true, displayOrder } });
    pachecoBranches.set(slug, branch.id);
  }
  const branch = await db.branch.upsert({
    where: { slug: "los-troncos" },
    create: {
      slug: "los-troncos", controlId: "los-troncos", name: "Kairos Los Troncos", active: true, displayOrder: 0,
      address: "Alfredo Palacios 331, local 7, Los Troncos del Talar",
      openingHours: "Lunes: 10:00 a 19:00\nMartes a jueves: 10:00 a 20:00\nViernes y sábados: 10:00 a 20:30\nDomingos: cerrado",
      phone: "1141753786"
    },
    update: {
      controlId: "los-troncos", active: true, displayOrder: 0, address: "Alfredo Palacios 331, local 7, Los Troncos del Talar",
      openingHours: "Lunes: 10:00 a 19:00\nMartes a jueves: 10:00 a 20:00\nViernes y sábados: 10:00 a 20:30\nDomingos: cerrado",
      phone: "1141753786"
    }
  });
  for (const [displayOrder, [slug, name, photoUrl, controlId]] of barbers.entries()) {
    await db.barber.upsert({ where: { slug: `los-troncos-${slug}` },
      create: { slug: `los-troncos-${slug}`, controlId, name, photoUrl, branchId: branch.id, active: true, displayOrder },
      update: { controlId, name, photoUrl, branchId: branch.id, active: true, displayOrder } });
  }
  for (const [displayOrder, [slug, name, photoUrl, controlId]] of pachecoOneBarbers.entries()) {
    await db.barber.upsert({ where: { slug: `pacheco-1-${slug}` },
      create: { slug: `pacheco-1-${slug}`, controlId, name, photoUrl, branchId: pachecoBranches.get("pacheco-1")!, active: true, displayOrder },
      update: { controlId, name, photoUrl, branchId: pachecoBranches.get("pacheco-1")!, active: true, displayOrder } });
  }
  for (const [displayOrder, [slug, name, photoUrl, controlId]] of pachecoTwoBarbers.entries()) {
    await db.barber.upsert({ where: { slug: `pacheco-2-${slug}` },
      create: { slug: `pacheco-2-${slug}`, controlId, name, photoUrl, branchId: pachecoBranches.get("pacheco-2")!, active: true, displayOrder },
      update: { controlId, name, photoUrl, branchId: pachecoBranches.get("pacheco-2")!, active: true, displayOrder } });
  }
  const branchIds = [branch.id, pachecoBranches.get("pacheco-1")!, pachecoBranches.get("pacheco-2")!];
  const categories = new Map<string, string>();
  for (const [[slug, name], displayOrder] of [...new Map(serviceDefinitions.map((service) => [service.categorySlug, service.categoryName] as const)).entries()].map((entry, index) => [entry, index] as const)) {
    const category = await db.category.upsert({ where: { slug }, create: { slug, name, displayOrder }, update: { name, displayOrder } });
    categories.set(slug, category.id);
  }
  for (const definition of serviceDefinitions) {
    const service = await db.service.upsert({
      where: { slug: definition.slug },
      create: { slug: definition.slug, name: definition.name, categoryId: categories.get(definition.categorySlug)!, active: true, bookingAvailable: true, displayOrder: definition.displayOrder },
      update: { name: definition.name, categoryId: categories.get(definition.categorySlug)!, active: true, bookingAvailable: true, displayOrder: definition.displayOrder }
    });
    for (const branchId of branchIds) {
      await db.branchService.upsert({
        where: { serviceId_branchId: { serviceId: service.id, branchId } },
        create: { serviceId: service.id, branchId, active: true, priceMinor: definition.priceMinor, durationMinutes: 30, bookingEnabled: true },
        update: { active: true, priceMinor: definition.priceMinor, durationMinutes: 30, bookingEnabled: true }
      });
    }
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
