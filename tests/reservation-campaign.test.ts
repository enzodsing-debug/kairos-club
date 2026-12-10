import assert from "node:assert/strict";
import test from "node:test";
import {
  reservationBranchDefaults,
  reservationDefaults,
  slotStarts,
  summarizeReservationCapacity,
  validateCampaignConfig
} from "../src/lib/reservation-campaign";

test("la campaña tiene 82 cupos reservables y 3 protegidos por fecha", () => {
  const total = summarizeReservationCapacity();
  assert.equal(total.reservable, 82);
  assert.equal(total.walkIn, 3);
  assert.deepEqual(total.byBranch.map((branch) => [branch.branchName, branch.reservable, branch.walkIn]), [
    ["Kairos Pacheco 1", 34, 3],
    ["Kairos Pacheco 2", 18, 0],
    ["Kairos Los Troncos", 30, 0]
  ]);
});

test("Agustín de Pacheco 1 conserva tres cupos de calle", () => {
  const pacheco = reservationBranchDefaults.find((branch) => branch.branchSlug === "pacheco-1");
  const agustin = pacheco?.rules.find((rule) => rule.barberName === "Agustín");
  assert.ok(agustin);
  const slots = slotStarts(reservationDefaults.startMinutes, reservationDefaults.endMinutes, agustin.durationMinutes, agustin.reservableSlots, agustin.walkInSlots);
  assert.deepEqual(slots.map((slot) => slot.reservable), [false, true, false, true, false, true]);
});

test("no permite publicar sin adicional y seña válidos", () => {
  const errors = validateCampaignConfig({
    startsOn: "2026-12-24",
    endsOn: "2026-12-24",
    startMinutes: 420,
    endMinutes: 600,
    basePriceMinor: 2000000,
    reservationFeeMinor: null,
    depositMinor: null,
    retentionMinutes: 10,
    publicEnabled: false
  });
  assert.equal(errors.length, 2);
});
