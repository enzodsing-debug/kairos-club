import assert from "node:assert/strict";
import test from "node:test";
import { findPointRuleForService, isCajaSourceSaleId } from "../src/lib/points";
import { defaultPointServiceRules } from "../src/lib/points-catalog";

const rules = defaultPointServiceRules.map((rule, index) => ({
  ...rule, id: `test-${index}`, active: true, displayOrder: index
}));

test("la venta confirmada conserva un identificador de línea de Caja", () => {
  assert.equal(isCajaSourceSaleId("sale_188f0197-3152-4f43-ac87-0da2e95cf296:0"), true);
  assert.equal(isCajaSourceSaleId("sale_188f0197-3152-4f43-ac87-0da2e95cf296:product"), true);
  assert.equal(isCajaSourceSaleId("registro:0"), false);
});

test("cada prestación usa su regla y los consumos ajenos no acreditan puntos", () => {
  assert.equal(findPointRuleForService("Corte", rules)?.points, 20);
  assert.equal(findPointRuleForService("Corte + Barba", rules)?.points, 23);
  assert.equal(findPointRuleForService("Global + Corte (Premium)", rules)?.points, 90);
  assert.equal(findPointRuleForService("Mechas + Corte (Común)", rules)?.points, 60);
  assert.equal(findPointRuleForService("Cera Hairssime Final X", rules, "PRODUCT")?.points, 21);
  assert.equal(findPointRuleForService("Coca Cola Lata 354ml", rules, "PRODUCT"), undefined);
  assert.equal(findPointRuleForService("Corte", rules, "PRODUCT"), undefined);
});
