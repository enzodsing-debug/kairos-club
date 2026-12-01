import assert from "node:assert/strict";
import test from "node:test";
import { availableSlots, bookingDates, dateAtUtc, openingWindow } from "../src/lib/booking";

test("Los Troncos respeta el cierre de cada día", () => {
  assert.deepEqual(openingWindow("2026-11-23"), [600, 1140]); // lunes
  assert.deepEqual(openingWindow("2026-11-24"), [600, 1200]); // martes
  assert.deepEqual(openingWindow("2026-11-27"), [600, 1230]); // viernes
  assert.equal(openingWindow("2026-11-29"), null); // domingo
});

test("nunca ofrece el horario ocupado ni el de cierre", () => {
  const slots = availableSlots("2026-11-27", [600], new Date("2026-11-25T12:00:00Z"));
  assert.equal(slots.includes(600), false);
  assert.equal(slots.includes(1200), true);
  assert.equal(slots.includes(1230), false);
});

test("acepta sólo fechas reales y limita el horizonte a 14 días", () => {
  assert.equal(dateAtUtc("2026-02-30"), null);
  assert.equal(bookingDates("2026-11-25").length, 14);
  assert.equal(bookingDates("2026-11-25").at(-1), "2026-12-08");
});
