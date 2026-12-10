import { formatMinutes } from "@/lib/booking";

export const reservationCampaignDates = ["2026-12-24", "2026-12-31"] as const;
export const reservationTimezone = "America/Argentina/Buenos_Aires";

export type ReservationRuleDefault = {
  barberName: string;
  aliases: string[];
  durationMinutes: number;
  reservableSlots: number;
  walkInSlots: number;
  priority: number;
};

export type ReservationBranchDefault = {
  branchSlug: string;
  branchName: string;
  rules: ReservationRuleDefault[];
};

export const reservationBranchDefaults: ReservationBranchDefault[] = [
  {
    branchSlug: "pacheco-1",
    branchName: "Kairos Pacheco 1",
    rules: [
      { barberName: "Carlos", aliases: ["carlos"], durationMinutes: 20, reservableSlots: 9, walkInSlots: 0, priority: 1 },
      { barberName: "Juanpi", aliases: ["juanpi", "juan pablo"], durationMinutes: 20, reservableSlots: 9, walkInSlots: 0, priority: 1 },
      { barberName: "Nico", aliases: ["nico", "benja", "benjamín", "benjamin"], durationMinutes: 20, reservableSlots: 9, walkInSlots: 0, priority: 1 },
      { barberName: "Agustín", aliases: ["agus", "agustín", "agustin"], durationMinutes: 20, reservableSlots: 3, walkInSlots: 3, priority: 3 },
      { barberName: "Lauty", aliases: ["lauti", "lauty"], durationMinutes: 20, reservableSlots: 4, walkInSlots: 0, priority: 3 }
    ]
  },
  {
    branchSlug: "pacheco-2",
    branchName: "Kairos Pacheco 2",
    rules: [
      { barberName: "Joaquín", aliases: ["joaquín", "joaquin"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 3 },
      { barberName: "Román", aliases: ["román", "roman"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 3 },
      { barberName: "Benjamín", aliases: ["benjamín", "benjamin", "benja"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 3 }
    ]
  },
  {
    branchSlug: "los-troncos",
    branchName: "Kairos Los Troncos",
    rules: [
      { barberName: "Braian", aliases: ["braian", "brian"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 1 },
      { barberName: "Lucas", aliases: ["lucas"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 1 },
      { barberName: "Agustín", aliases: ["agus", "agustín", "agustin"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 1 },
      { barberName: "Gonza", aliases: ["gonza", "gonzalo"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 1 },
      { barberName: "Santi", aliases: ["santi", "santiago"], durationMinutes: 30, reservableSlots: 6, walkInSlots: 0, priority: 1 }
    ]
  }
];

export const reservationDefaults = {
  serviceSlug: "corte",
  serviceName: "Corte",
  basePriceMinor: 2000000,
  reservationFeeMinor: 500000,
  depositMinor: 1250000,
  retentionMinutes: 10,
  startMinutes: 420,
  endMinutes: 600,
  publicEnabled: false
} as const;

export function normalizePersonName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function matchesBarberAlias(name: string, aliases: string[]) {
  const normalized = normalizePersonName(name);
  return aliases.some((alias) => normalizePersonName(alias) === normalized);
}

export function getBranchDefault(branchSlug: string) {
  return reservationBranchDefaults.find((branch) => branch.branchSlug === branchSlug) ?? null;
}

export function campaignSlug(date: string) {
  return `corte-${date}`;
}

export function validateCampaignConfig(config: {
  startsOn: string;
  endsOn: string;
  startMinutes: number;
  endMinutes: number;
  basePriceMinor: number | null;
  reservationFeeMinor: number | null;
  depositMinor: number | null;
  retentionMinutes: number;
  publicEnabled: boolean;
}) {
  const errors: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(config.startsOn) || config.startsOn !== config.endsOn) errors.push("La campaña debe corresponder a una sola fecha válida.");
  if (config.startMinutes < 0 || config.startMinutes >= 1440 || config.endMinutes <= config.startMinutes || config.endMinutes > 1440) errors.push("La ventana horaria no es válida.");
  if (!config.basePriceMinor || config.basePriceMinor <= 0) errors.push("El precio base debe ser mayor a cero.");
  if (config.reservationFeeMinor === null || config.reservationFeeMinor < 0) errors.push("Falta definir el adicional de reserva.");
  if (config.depositMinor === null || config.depositMinor <= 0) errors.push("Falta definir la seña.");
  if (config.depositMinor !== null && config.basePriceMinor !== null && config.depositMinor > config.basePriceMinor + (config.reservationFeeMinor ?? 0)) errors.push("La seña no puede superar el total de la reserva.");
  if (!Number.isInteger(config.retentionMinutes) || config.retentionMinutes < 1 || config.retentionMinutes > 60) errors.push("La retención debe estar entre 1 y 60 minutos.");
  if (config.publicEnabled) errors.push("La publicación queda bloqueada hasta configurar un proveedor o validación de pago.");
  return errors;
}

export function summarizeReservationCapacity() {
  return reservationBranchDefaults.reduce((summary, branch) => {
    const reservable = branch.rules.reduce((total, rule) => total + rule.reservableSlots, 0);
    const walkIn = branch.rules.reduce((total, rule) => total + rule.walkInSlots, 0);
    summary.reservable += reservable;
    summary.walkIn += walkIn;
    summary.byBranch.push({ branchName: branch.branchName, reservable, walkIn });
    return summary;
  }, { reservable: 0, walkIn: 0, byBranch: [] as Array<{ branchName: string; reservable: number; walkIn: number }> });
}

export function slotStarts(startMinutes: number, endMinutes: number, durationMinutes: number, reservableSlots: number, walkInSlots = 0) {
  const slots: Array<{ startMinutes: number; reservable: boolean }> = [];
  let cursor = startMinutes;
  let reserved = 0;
  let protectedWalkIns = 0;
  while (cursor + durationMinutes <= endMinutes && (reserved < reservableSlots || protectedWalkIns < walkInSlots)) {
    if (protectedWalkIns < walkInSlots && reserved < reservableSlots && walkInSlots > 0 && protectedWalkIns <= reserved) {
      slots.push({ startMinutes: cursor, reservable: false });
      protectedWalkIns++;
    } else if (reserved < reservableSlots) {
      slots.push({ startMinutes: cursor, reservable: true });
      reserved++;
    } else {
      slots.push({ startMinutes: cursor, reservable: false });
      protectedWalkIns++;
    }
    cursor += durationMinutes;
  }
  return slots;
}

export function formatReservationWindow(startMinutes: number, endMinutes: number) {
  return `${formatMinutes(startMinutes)} a ${formatMinutes(endMinutes)}`;
}
