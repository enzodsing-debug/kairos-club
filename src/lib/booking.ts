export const slotMinutes = 30;
export const zone = "America/Argentina/Buenos_Aires";
// Temporary public switch. Keep the booking routes and data in place for reactivation.
export const bookingEnabled = process.env.KAIROS_BOOKING_ENABLED === "1";

export function localToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function dateAtUtc(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const value = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(value.getTime()) && value.toISOString().slice(0, 10) === date ? value : null;
}

export function bookingDates(today = localToday()) {
  const start = dateAtUtc(today);
  if (!start) throw new Error("Fecha local inválida");
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

export function openingWindow(date: string): [number, number] | null {
  const parsed = dateAtUtc(date);
  if (!parsed) return null;
  const weekday = parsed.getUTCDay();
  if (weekday === 0) return null;
  return [600, weekday === 1 ? 1140 : weekday <= 4 ? 1200 : 1230];
}

export function formatMinutes(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function availableSlots(date: string, occupied: number[], now = new Date()) {
  const window = openingWindow(date);
  if (!window) return [];
  const busy = new Set(occupied);
  const localTime = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const currentMinutes = Number(localTime.slice(0, 2)) * 60 + Number(localTime.slice(3, 5));
  return Array.from({ length: Math.floor((window[1] - window[0]) / slotMinutes) }, (_, i) => window[0] + i * slotMinutes)
    .filter((minute) => !busy.has(minute) && (date !== localToday(now) || minute > currentMinutes));
}
