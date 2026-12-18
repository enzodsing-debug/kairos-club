export const slotMinutes = 30;
export const zone = "America/Argentina/Buenos_Aires";
export const bookingEnabled = true;
export const bookingHoldMinutes = 30;
const twentyMinuteBarberSlugs = new Set(["pacheco-1-juampi", "pacheco-1-carlos", "pacheco-1-benja"]);
const twentyMinuteBarberControlIds = new Set(["bar-p1-juampi", "bar-p1-carlos", "bar-p1-benja"]);
const allDayBarberControlIds = new Set([
  "bar_eefedc2b-d9b8-403c-8353-9c08fee06bbd",
  "bar_86b25c3b-2a51-4161-8fb0-dd6e00424013",
  "bar_b96cd556-b0eb-4caa-a846-174ac1994527",
  "bar-lt-santi-kairos",
  "bar-p1-santi-kairos",
  "bar-p2-santi-kairos",
]);
const specialBookingDates: string[] = ["2026-12-24", "2026-12-31"];

export function localToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function dateAtUtc(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const value = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(value.getTime()) && value.toISOString().slice(0, 10) === date ? value : null;
}

export function bookingDates(today = localToday()) {
  if (!dateAtUtc(today)) throw new Error("Fecha local inválida");
  return specialBookingDates.filter((date) => date >= today);
}

export function bookingSlotMinutesForBarber(barber: { slug?: string | null; controlId?: string | null; name?: string | null }) {
  const slug = barber.slug?.toLowerCase() ?? "";
  const controlId = barber.controlId?.toLowerCase() ?? "";
  const name = barber.name?.trim().toLowerCase() ?? "";
  return twentyMinuteBarberSlugs.has(slug) || twentyMinuteBarberControlIds.has(controlId) ||
    (name === "juampi" || name === "carlos" || name === "carlitos" || (name === "nico" && slug === "pacheco-1-benja"))
    ? 20
    : slotMinutes;
}

export function bookingEndMinutesForBarber(barber: { slug?: string | null; controlId?: string | null; name?: string | null } | null | undefined) {
  const slug = barber?.slug?.toLowerCase() ?? "";
  const controlId = barber?.controlId?.toLowerCase() ?? "";
  const name = barber?.name?.trim().toLowerCase() ?? "";
  const isSanti = allDayBarberControlIds.has(controlId) || name.includes("santi") || slug.endsWith("-santi");
  return isSanti ? 1_320 : 600;
}

export function bookingExpiresAt(now = new Date()) {
  return new Date(now.getTime() + bookingHoldMinutes * 60 * 1000);
}

export function openingWindow(date: string): [number, number] | null {
  if (!bookingDates().includes(date)) return null;
  return [420, 1_320];
}

export function formatMinutes(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function availableSlots(date: string, occupied: number[], now = new Date(), intervalMinutes = slotMinutes, endMinutes = 1_320) {
  const window = openingWindow(date);
  if (!window) return [];
  const busy = new Set(occupied);
  const localTime = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const currentMinutes = Number(localTime.slice(0, 2)) * 60 + Number(localTime.slice(3, 5));
  return Array.from({ length: Math.floor((endMinutes - window[0]) / intervalMinutes) }, (_, i) => window[0] + i * intervalMinutes)
    .filter((minute) => !busy.has(minute) && (date !== localToday(now) || minute > currentMinutes));
}
