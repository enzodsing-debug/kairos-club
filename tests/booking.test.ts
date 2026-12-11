import assert from "node:assert/strict";
import test from "node:test";
import { availableSlots, bookingDates, dateAtUtc, openingWindow } from "../src/lib/booking";

test("la agenda especial sólo abre el 24 y el 31 de 07:00 a 22:00", () => {
  assert.deepEqual(bookingDates("2026-12-10"), ["2026-12-24", "2026-12-31"]);
  assert.deepEqual(openingWindow("2026-12-24"), [420, 1320]);
  assert.deepEqual(openingWindow("2026-12-31"), [420, 1320]);
  assert.equal(openingWindow("2026-12-23"), null);
});

test("nunca ofrece el horario ocupado ni el de cierre", () => {
  const slots = availableSlots("2026-12-24", [600], new Date("2026-12-20T12:00:00Z"));
  assert.equal(slots.includes(600), false);
  assert.equal(slots.includes(1200), true);
  assert.equal(slots.includes(1290), true);
  assert.equal(slots.includes(1320), false);
});

test("acepta sólo fechas reales y oculta las fechas especiales pasadas", () => {
  assert.equal(dateAtUtc("2026-02-30"), null);
  assert.deepEqual(bookingDates("2026-12-25"), ["2026-12-31"]);
  assert.deepEqual(bookingDates("2027-01-01"), []);
});
