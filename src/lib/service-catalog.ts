export const WEB_RESERVATION_FEE_MINOR = 0;

export const catalogBranches = [
  { id: "default-los-troncos", slug: "los-troncos", name: "Kairos Los Troncos" },
  { id: "default-pacheco-1", slug: "pacheco-1", name: "Kairos Pacheco 1" },
  { id: "default-pacheco-2", slug: "pacheco-2", name: "Kairos Pacheco 2" }
] as const;

export type ServiceDefinition = {
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  displayOrder: number;
  priceMinor: number;
};

export const serviceDefinitions: ServiceDefinition[] = [
  { slug: "barba", name: "Barba", categorySlug: "barba", categoryName: "Barba", displayOrder: 0, priceMinor: 1700000 },
  { slug: "corte", name: "Corte", categorySlug: "cabello", categoryName: "Cabello", displayOrder: 0, priceMinor: 2500000 },
  { slug: "corte-jubilado", name: "Corte Jubilado", categorySlug: "cabello", categoryName: "Cabello", displayOrder: 1, priceMinor: 1500000 },
  { slug: "global-comun-sin-corte", name: "Global Común (SIN CORTE)", categorySlug: "colores", categoryName: "Colores", displayOrder: 0, priceMinor: 7000000 },
  { slug: "global-premium-sin-corte", name: "Global Premium (SIN CORTE)", categorySlug: "colores", categoryName: "Colores", displayOrder: 1, priceMinor: 9000000 },
  { slug: "mechas-comun-sin-corte", name: "Mechas Común (SIN CORTE)", categorySlug: "colores", categoryName: "Colores", displayOrder: 2, priceMinor: 6000000 },
  { slug: "mechas-premium-sin-corte", name: "Mechas Premium (SIN CORTE)", categorySlug: "colores", categoryName: "Colores", displayOrder: 3, priceMinor: 7500000 },
  { slug: "alisado-corte", name: "Alisado + Corte", categorySlug: "combos", categoryName: "Combos", displayOrder: 0, priceMinor: 4000000 },
  { slug: "corte-color", name: "Corte + Color (tintura)", categorySlug: "combos", categoryName: "Combos", displayOrder: 1, priceMinor: 3000000 },
  { slug: "corte-barba", name: "Corte + Barba", categorySlug: "combos", categoryName: "Combos", displayOrder: 2, priceMinor: 2000000 },
  { slug: "global-corte-comun", name: "Global + Corte (Común)", categorySlug: "combos", categoryName: "Combos", displayOrder: 3, priceMinor: 7000000 },
  { slug: "global-corte-premium", name: "Global + Corte (Premium)", categorySlug: "combos", categoryName: "Combos", displayOrder: 4, priceMinor: 9000000 },
  { slug: "mechas-corte-comun", name: "Mechas + Corte (Común)", categorySlug: "combos", categoryName: "Combos", displayOrder: 5, priceMinor: 6000000 },
  { slug: "mechas-corte-premium", name: "Mechas + Corte (Premium)", categorySlug: "combos", categoryName: "Combos", displayOrder: 6, priceMinor: 7500000 },
];

export function formatArsMinor(amountMinor: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(amountMinor / 100);
}

export function webReservationPriceMinor(priceMinor: number | null) {
  return priceMinor;
}

export function effectiveServicePriceMinor(serviceName: string, priceMinor: number, branchId?: string): number;
export function effectiveServicePriceMinor(serviceName: string, priceMinor: number | null, branchId?: string): number | null;
export function effectiveServicePriceMinor(serviceName: string, priceMinor: number | null, branchId?: string) {
  if (priceMinor === null) return null;
  const normalized = serviceName.trim().toLowerCase().replace(/\s+/g, " ");
  const branchSlug = catalogBranches.find((branch) => branch.id === branchId || branch.slug === branchId)?.slug;
  if (normalized === "corte") return branchSlug === "pacheco-1" ? 2_000_000 : 1_700_000;
  const fixed = serviceDefinitions.find((service) => service.name.toLowerCase() === normalized)?.priceMinor;
  return fixed ?? priceMinor;
}

const categoryDefinitions = [
  { slug: "barba", name: "Barba", displayOrder: 0 },
  { slug: "cabello", name: "Cabello", displayOrder: 1 },
  { slug: "colores", name: "Colores", displayOrder: 2 },
  { slug: "combos", name: "Combos", displayOrder: 3 }
] as const;

export function defaultCatalog() {
  return categoryDefinitions.map((category) => ({
    id: `default-category-${category.slug}`,
    ...category,
    services: serviceDefinitions.filter((service) => service.categorySlug === category.slug).map((service) => ({
      id: `default-service-${service.slug}`,
      slug: service.slug,
      name: service.name,
      displayOrder: service.displayOrder,
      branches: catalogBranches.map((branch) => ({ branchId: branch.id, priceMinor: effectiveServicePriceMinor(service.name, service.priceMinor, branch.id) }))
    }))
  }));
}

export function defaultService(slug: string) {
  const definition = serviceDefinitions.find((service) => service.slug === slug);
  if (!definition) return null;
  const category = categoryDefinitions.find((item) => item.slug === definition.categorySlug)!;
  return {
    id: `default-service-${definition.slug}`,
    slug: definition.slug,
    name: definition.name,
    description: null,
    coverUrl: null,
    galleryUrls: [],
    variant: null,
    active: true,
    bookingAvailable: false,
    displayOrder: definition.displayOrder,
    category: { id: `default-category-${category.slug}`, ...category },
    branches: catalogBranches.map((branch) => ({
      serviceId: `default-service-${definition.slug}`,
      branchId: branch.id,
      active: true,
      durationMinutes: null,
      priceMinor: effectiveServicePriceMinor(definition.name, definition.priceMinor, branch.id),
      promoPriceMinor: null,
      promoStartsAt: null,
      promoEndsAt: null,
      promoTerms: null,
      bookingEnabled: false,
      branch
    }))
  };
}
