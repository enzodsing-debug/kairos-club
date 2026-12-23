export const defaultPointsSettings = { pointsPerThousand: 1, validityMonths: 18 } as const;

export const defaultPointServiceRules = [
  { slug: "corte", name: "Corte", category: "Servicios", priceMinor: 2_000_000, points: 20, displayOrder: 0 },
  { slug: "corte-santi-kairos", name: "Corte Santi Kairos", category: "Servicios", priceMinor: 3_000_000, points: 30, displayOrder: 0 },
  { slug: "corte-barba", name: "Corte + barba", category: "Servicios", priceMinor: 2_300_000, points: 23, displayOrder: 1 },
  { slug: "barba", name: "Barba", category: "Servicios", priceMinor: 1_200_000, points: 12, displayOrder: 2 },
  { slug: "corte-jubilado", name: "Corte Jubilado", category: "Servicios", priceMinor: 1_000_000, points: 10, displayOrder: 3 },
  { slug: "color-comun", name: "Color común", category: "Color", priceMinor: 3_000_000, points: 30, displayOrder: 3 },
  { slug: "mechas", name: "Mechas", category: "Color", priceMinor: 6_000_000, points: 60, displayOrder: 4 },
  { slug: "mechas-premium", name: "Mechas premium", category: "Color", priceMinor: 7_500_000, points: 75, displayOrder: 5 },
  { slug: "global", name: "Global", category: "Color", priceMinor: 7_000_000, points: 70, displayOrder: 6 },
  { slug: "global-premium", name: "Global premium", category: "Color", priceMinor: 9_000_000, points: 90, displayOrder: 7 },
  { slug: "alisado-corte", name: "Alisado + corte", category: "Combos", priceMinor: 4_000_000, points: 40, displayOrder: 8 },
  { slug: "cera", name: "Cera", category: "Productos", priceMinor: 2_100_000, points: 21, displayOrder: 9 },
  { slug: "cera-hairssime-final-fx", name: "Cera Hairssime Final FX", category: "Productos", priceMinor: 2_100_000, points: 21, displayOrder: 10 },
  { slug: "cera-the-hunter", name: "Cera The Hunter", category: "Productos", priceMinor: 2_200_000, points: 22, displayOrder: 11 },
  { slug: "polvo-texturizador-vousy", name: "Polvo texturizador Vousy", category: "Productos", priceMinor: 1_200_000, points: 12, displayOrder: 12 },
  { slug: "shampoo-matizador-novalook", name: "Shampoo matizador Novalook", category: "Productos", priceMinor: 850_000, points: 9, displayOrder: 13 },
  { slug: "shampoo-vousy-cabello-barba", name: "Shampoo Vousy cabello y barba", category: "Productos", priceMinor: 1_200_000, points: 12, displayOrder: 14 },
  { slug: "aceite-barba-melon", name: "Aceite para barba Melon Beard Oil", category: "Productos", priceMinor: 800_000, points: 8, displayOrder: 15 }
] as const;

export const defaultPointRewards = [
  { name: "25% OFF en barba", description: "Descuento exclusivo en el servicio de barba.", pointsCost: 60, displayOrder: 0 },
  { name: "50% OFF en polvo texturizador", description: "Mitad de precio en polvo texturizador.", pointsCost: 100, displayOrder: 1 },
  { name: "25% OFF en corte + barba", description: "Descuento sobre el combo corte + barba.", pointsCost: 150, displayOrder: 2 },
  { name: "50% OFF en corte", description: "Mitad de precio en un corte.", pointsCost: 200, displayOrder: 3 },
  { name: "Polvo texturizador gratis", description: "Un producto sin cargo.", pointsCost: 220, displayOrder: 4 },
  { name: "Cera gratis", description: "Una cera sin cargo.", pointsCost: 250, displayOrder: 5 },
  { name: "Corte gratis", description: "Un corte sin cargo.", pointsCost: 300, displayOrder: 6 },
  { name: "Corte + barba gratis", description: "El combo completo sin cargo.", pointsCost: 400, displayOrder: 7 },
  { name: "Kit de styling", description: "Cera + polvo texturizador.", pointsCost: 450, displayOrder: 8 },
  { name: "50% OFF en alisado + corte", description: "Mitad de precio en el combo.", pointsCost: 500, displayOrder: 9 },
  { name: "50% OFF en mechas o global estándar", description: "Elegí una de las dos opciones estándar.", pointsCost: 600, displayOrder: 10 },
  { name: "Experiencia Kairos", description: "Corte + barba + cera + polvo texturizador.", pointsCost: 800, displayOrder: 11 }
] as const;

export const defaultPointBonuses = [
  { action: "Primer servicio como miembro", points: 10, displayOrder: 0 },
  { action: "Referir a un nuevo cliente que realiza un corte", points: 20, displayOrder: 1 },
  { action: "Completar 3 visitas en 30 días", points: 10, displayOrder: 2 },
  { action: "Realizar un servicio durante su cumpleaños", points: 20, displayOrder: 3 },
  { action: "Cortarse en horarios seleccionados", points: 5, displayOrder: 4 },
  { action: "Campañas especiales / puntos dobles", points: 0, displayOrder: 5 }
] as const;

export function normalizePointName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export function formatPointPrice(minor: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(minor / 100);
}

export type PointServiceRule = { id: string; slug: string; name: string; category: string; priceMinor: number; points: number; active: boolean; displayOrder: number };
export type PointReward = { id: string; name: string; description: string | null; pointsCost: number; active: boolean; displayOrder: number };
