import { z } from "zod";

export type FormState = { message: string; ok?: boolean };
const optionalText = (max: number) => z.string().trim().max(max).transform((s) => s || null);
export const emailSchema = z.email().max(254).transform((email) => email.toLowerCase());
export const passwordSchema = z.string().min(1).max(128);
const birthDate = z.string().trim().transform((value) => {
  const slashFormat = value.match(/^(\\d{2})\\/(\\d{2})\\/(\\d{4})$/);
  if (slashFormat) return `${slashFormat[3]}-${slashFormat[2]}-${slashFormat[1]}`;
  if (/^\\d{8}$/.test(value)) return `${value.slice(4, 8)}-${value.slice(2, 4)}-${value.slice(0, 2)}`;
  return value;
}).pipe(z.union([z.literal(""), z.iso.date().refine((date) =>
  date >= "1900-01-01" && date <= new Date().toISOString().slice(0, 10)
)]).transform((date) => date ? new Date(`${date}T00:00:00.000Z`) : null));
export const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(70),
  lastName: z.string().trim().min(1).max(70),
  phone: z.union([z.literal(""), z.string().trim().regex(/^[+()\d .-]{6,35}$/)]).transform((s) => s || null),
  birthDate,
  preferredBranchId: optionalText(50),
  favoriteBarberId: optionalText(50)
});
const text = (data: FormData, name: string) => String(data.get(name) ?? "");
export function profileFields(data: FormData) {
  return { firstName: text(data, "firstName"), lastName: text(data, "lastName"), phone: text(data, "phone"),
    birthDate: text(data, "birthDate"), preferredBranchId: text(data, "preferredBranchId"), favoriteBarberId: text(data, "favoriteBarberId") };
}

export const slugSchema = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(90);
const httpsUrl = z.url({ protocol: /^https$/ }).max(1000).refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password;
});
export const optionalUrl = z.union([z.literal("").transform(() => null), httpsUrl]);
const order = z.coerce.number().int().min(0).max(10000);
const id = z.string().max(50);
export const categorySchema = z.object({ id, slug: slugSchema, name: z.string().trim().min(1).max(100), displayOrder: order });
export const branchSchema = categorySchema.extend({
  description: optionalText(1500), address: optionalText(300), openingHours: optionalText(500), phone: optionalText(50),
  mapsUrl: optionalUrl, reviewUrl: optionalUrl, photoUrl: optionalUrl, active: z.boolean()
});
export const barberSchema = categorySchema.extend({
  branchId: id.min(1), bio: optionalText(2000), photoUrl: optionalUrl, active: z.boolean(),
  specialties: z.string().max(1000).transform((s) => s.split(/\r?\n/).map((v) => v.trim()).filter(Boolean)).pipe(z.array(z.string().max(100)).max(12)),
  portfolioUrls: z.string().max(7500).transform((s) => s.split(/\r?\n/).map((v) => v.trim()).filter(Boolean)).pipe(z.array(httpsUrl).max(8))
});
export const serviceSchema = categorySchema.extend({
  categoryId: id.min(1), description: optionalText(3000), coverUrl: optionalUrl, variant: optionalText(100),
  active: z.boolean(), bookingAvailable: z.boolean(),
  galleryUrls: z.string().max(7500).transform((s) => s.split(/\r?\n/).map((v) => v.trim()).filter(Boolean))
    .pipe(z.array(httpsUrl).max(8))
});
const wholeAmount = (max: number) => z.union([z.literal("").transform(() => null),
  z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max))]);
const minorAmount = z.union([z.literal("").transform(() => null),
  z.string().regex(/^\d{1,7}([.,]\d{1,2})?$/).transform((s) => Math.round(Number(s.replace(",", ".")) * 100))
    .pipe(z.number().int().min(0).max(999999999))]);
const localDateTime = z.union([z.literal("").transform(() => null),
  z.iso.datetime({ local: true }).refine((s) => s.length === 16).transform((s) => new Date(`${s}:00-03:00`))]);
export const offeringSchema = z.object({
  serviceId: id.min(1), branchId: id.min(1), active: z.boolean(), bookingEnabled: z.boolean(),
  durationMinutes: wholeAmount(1440), priceMinor: minorAmount, promoPriceMinor: minorAmount,
  promoStartsAt: localDateTime, promoEndsAt: localDateTime, promoTerms: optionalText(1500)
}).refine((data) => {
  if (data.promoPriceMinor === null) return !data.promoStartsAt && !data.promoEndsAt && !data.promoTerms;
  return data.priceMinor !== null && data.promoPriceMinor < data.priceMinor &&
    !!data.promoStartsAt && !!data.promoEndsAt && data.promoStartsAt < data.promoEndsAt && !!data.promoTerms;
}, "La promoción necesita un precio menor al habitual, fechas válidas y condiciones.");
export const catalogSettingsSchema = z.object({ priceLabel: z.string().trim().min(1).max(80) });

export function formFields(data: FormData, strings: string[], booleans: string[] = []) {
  return Object.fromEntries([...strings.map((name) => [name, text(data, name)]),
    ...booleans.map((name) => [name, data.get(name) === "on"])]);
}
