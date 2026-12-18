export function displayBarberName(barber: { name: string; slug?: string; controlId?: string | null }) {
  return barber.slug === "pacheco-1-benja" || barber.controlId === "bar-p1-benja" ? "Nico" : barber.name;
}


type BarberReference = { name?: string | null; slug?: string | null; controlId?: string | null };

export function isFeaturedBarber(barber: BarberReference) {
  const name = barber.name?.trim().toLowerCase() ?? "";
  const slug = barber.slug?.trim().toLowerCase() ?? "";
  return name === "santi kairos" || slug.endsWith("-santi-kairos") ||
    barber.controlId === "bar-lt-santi-kairos" || barber.controlId === "bar-p1-santi-kairos" ||
    barber.controlId === "bar-p2-santi-kairos";
}

export function effectiveBarberServicePriceMinor(serviceName: string, priceMinor: number | null, barber: BarberReference | null) {
  if (priceMinor === null) return null;
  return isFeaturedBarber(barber ?? {}) && serviceName.trim().toLowerCase() === "corte" ? 3_000_000 : priceMinor;
}
