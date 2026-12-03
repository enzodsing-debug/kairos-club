import { db } from "../src/lib/db";

// Datos confirmados por Kairos Caja y por el material entregado por el dueño.
const barbers = [
  ["lucas", "Lucas", "/barberos/lucas.jpg", "bar-lt-lucas"],
  ["agustin", "Agustín", "/barberos/agustin.jpg", "bar-lt-agus"],
  ["brian", "Brian", "/barberos/brian.jpg", "bar-lt-brian"],
  ["gonza", "Gonza", "/barberos/gonza.jpg", "bar-lt-gonza"],
  ["santi", "Santi Vayva", "/barberos/santi.jpg", "bar_eefedc2b-d9b8-403c-8353-9c08fee06bbd"]
] as const;

const pachecoOneBarbers = [
  ["carlos", "Carlos", "/barberos/pacheco-carlos.jpg", "bar-p1-carlos"],
  ["juampi", "Juampi", "/barberos/pacheco-juampi.jpg", "bar-p1-juampi"],
  ["agus", "Agus", "/barberos/pacheco-agus.jpg", "bar-p1-agus"],
  ["benja", "Benja", "/barberos/pacheco1-benja.jpg", "bar-p1-benja"],
  ["lauti", "Lauti", "/barberos/pacheco-lauti.png", "bar-p1-lauti"]
] as const;

const pachecoTwoBarbers = [
  ["joaquin", "Joaquín", "/barberos/pacheco2-joaquin.png", "bar-p2-joaquin"],
  ["roman", "Román", "/barberos/pacheco2-roman.jpg", "bar-p2-roman"],
  ["benja", "Benja", "/barberos/pacheco2-benja.png", "bar-p2-benja"]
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
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
