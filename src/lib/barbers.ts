export function displayBarberName(barber: { name: string; slug?: string; controlId?: string | null }) {
  return barber.slug === "pacheco-1-benja" || barber.controlId === "bar-p1-benja" ? "Nico" : barber.name;
}


type BarberReference = { name?: string | null; slug?: string | null; controlId?: string | null };

export function isFeaturedBarber(barber: BarberReference) {
  const name = barber.name?.trim().toLowerCase() ?? "";
  const slug = barber.slug?.trim().toLowerCase() ?? "";
  return name.includes("santi") || slug.endsWith("-santi") || barber.controlId === "bar_eefedc2b-d9b8-403c-8353-9c08fee06bbd";
}

export function effectiveBarberServicePriceMinor(serviceName: string, priceMinor: number | null, barber: BarberReference | null) {
  if (priceMinor === null) return null;
  return isFeaturedBarber(barber ?? {}) && serviceName.trim().toLowerCase() === "corte" ? 3_000_000 : priceMinor;
}
