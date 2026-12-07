export function displayBarberName(barber: { name: string; slug?: string; controlId?: string | null }) {
  return barber.slug === "pacheco-1-benja" || barber.controlId === "bar-p1-benja" ? "Nico" : barber.name;
}
