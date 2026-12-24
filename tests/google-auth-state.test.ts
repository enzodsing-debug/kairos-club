import assert from "node:assert/strict";
import test from "node:test";
import { googleLinkSessionMatches, googleStateCookie, readGoogleState } from "../src/lib/google-auth-state";

const state = "s".repeat(43);

test("el estado conserva los recorridos de registro e ingreso existentes", () => {
  for (const mode of ["signup", "login"] as const) {
    assert.deepEqual(readGoogleState(googleStateCookie(state, { mode }), state), { mode });
  }
});

test("el estado de vinculación queda asociado al usuario original", () => {
  const context = { mode: "link", userId: "original-customer" } as const;
  assert.deepEqual(readGoogleState(googleStateCookie(state, context), state), context);
  assert.equal(googleLinkSessionMatches(context, { id: context.userId, active: true, role: "CUSTOMER" }), true);
  assert.equal(googleLinkSessionMatches(context, { id: "another-customer", active: true, role: "CUSTOMER" }), false);
  assert.equal(googleLinkSessionMatches(context, null), false);
  assert.equal(googleLinkSessionMatches(context, { id: context.userId, active: false, role: "CUSTOMER" }), false);
  assert.equal(googleLinkSessionMatches(context, { id: context.userId, active: true, role: "ADMIN" }), false);
});

test("rechaza estado ausente, alterado o vinculación sin usuario", () => {
  for (const raw of [undefined, "", `${state}.link`, `${state}.link.`, `${state}.link.customer.extra`, `${state}.signup.customer`]) {
    assert.equal(readGoogleState(raw, state), null);
  }
  assert.equal(readGoogleState(`${state}.link.original-customer`, "x".repeat(43)), null);
  assert.equal(readGoogleState(`${state}.login`, ""), null);
});
