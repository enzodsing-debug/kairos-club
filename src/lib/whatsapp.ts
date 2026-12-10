import { formatMinutes } from "./booking";

function phoneDigits(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("54")) return digits;
  if (digits.startsWith("0")) return `54${digits.slice(1)}`;
  return `549${digits}`;
}

export function bookingWhatsAppUrl(phone: string | null, message: string) {
  const normalized = phoneDigits(phone ?? process.env.KAIROS_WHATSAPP_PHONE ?? "");
  return normalized ? `https://wa.me/${normalized}?text=${encodeURIComponent(message)}` : null;
}

export function bookingWhatsAppMessage(input: {
  firstName: string;
  lastName: string;
  branchName: string;
  barberName: string;
  serviceName: string;
  date: string;
  startMinutes: number;
  totalMinor: number | null;
  depositMinor: number | null;
}) {
  const date = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${input.date}T00:00:00.000Z`));
  const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
  const alias = process.env.KAIROS_PAYMENT_ALIAS?.trim() || "a confirmar por la cajera";
  return [
    "Hola, quiero reservar un turno en Kairos Club.",
    `Soy: ${input.firstName} ${input.lastName}`,
    `Sucursal: ${input.branchName}`,
    `Barbero: ${input.barberName}`,
    `Servicio: ${input.serviceName}`,
    `Día: ${date}`,
    `Hora: ${formatMinutes(input.startMinutes)}`,
    `Total del servicio web: ${input.totalMinor === null ? "a confirmar" : ars.format(input.totalMinor / 100)}`,
    `Seña del 50%: ${input.depositMinor === null ? "a confirmar" : ars.format(input.depositMinor / 100)}`,
    `Alias: ${alias}`,
    "Envío el comprobante por este medio para que me confirmen el turno."
  ].join("\n");
}
