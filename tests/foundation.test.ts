import assert from "node:assert/strict";
import test from "node:test";
import { digest, hashPassword, newToken, verifyPassword } from "../src/lib/credentials";
import { offeringSchema, profileSchema, serviceSchema } from "../src/lib/forms";
import { visiblePrice } from "../src/lib/pricing";

test("las contraseñas se salan y se verifican con scrypt", async () => {
  const plain = "KairosDemo-Test!";
  const [first, second] = await Promise.all([hashPassword(plain), hashPassword(plain)]);
  assert.notEqual(first, second);
  assert.equal(await verifyPassword(plain, first), true);
  assert.equal(await verifyPassword("incorrecta", first), false);
  assert.equal(await verifyPassword(plain, "hash-daño"), false);
});

test("los tokens opacos tienen 256 bits de entropía y se guardan como digest", () => {
  const token = newToken();
  assert.equal(Buffer.from(token, "base64url").length, 32);
  assert.notEqual(token, newToken());
  assert.match(digest(token), /^[a-z0-9]{64}$/);
});

test("los datos opcionales vacíos se normalizan y se prohíben fechas futuras", () => {
  const profile = { firstName: " Ana ", lastName: "Díaz", phone: "", preferredBranchId: "", favoriteBarberId: "", birthDate: "" };
  assert.deepEqual(profileSchema.parse(profile), {
    firstName: "Ana", lastName: "Díaz", phone: null, preferredBranchId: null, favoriteBarberId: null, birthDate: null
  });
  assert.equal(profileSchema.safeParse({ ...profile, birthDate: "2999-05-04" }).success, false);
});

test("se requiere un precio base mayor, un intervalo y condiciones para una promoción", () => {
  const input = { serviceId: "s", branchId: "b", active: true, bookingEnabled: false, durationMinutes: "",
    priceMinor: "1500,50", promoPriceMinor: "1200", promoStartsAt: "2026-11-24T09:00",
    promoEndsAt: "2026-11-26T21:00", promoTerms: "En salón." };
  const offer = offeringSchema.parse(input);
  assert.equal(offer.priceMinor, 150050);
  assert.equal(offer.promoStartsAt?.toISOString(), "2026-11-24T12:00:00.000Z");
  assert.equal(offeringSchema.safeParse({ ...input, promoPriceMinor: "1501" }).success, false);
  assert.equal(offeringSchema.safeParse({ ...input, promoTerms: "" }).success, false);
  assert.ok(visiblePrice(offer, "Consultar precio", new Date("2026-11-25")).promotion);
  assert.equal(visiblePrice(offer, "Consultar precio", offer.promoEndsAt!).promotion, null);
  assert.equal(visiblePrice({ ...offer, priceMinor: null }, "Consultar precio").normal, "Consultar precio");
});

test("un servicio rechaza URLs inseguras en su galería", () => {
  const service = { id: "", slug: "corte", name: "Corte", displayOrder: "1", categoryId: "c",
    description: "", coverUrl: "", variant: "", active: false, bookingAvailable: false };
  assert.equal(serviceSchema.safeParse({ ...service, galleryUrls: "http://example.org/a.jpg" }).success, false);
  assert.equal(serviceSchema.safeParse({ ...service, galleryUrls: "https://example.org/a.jpg" }).success, true);
});
