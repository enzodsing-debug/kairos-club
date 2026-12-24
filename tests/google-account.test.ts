import assert from "node:assert/strict";
import test from "node:test";
import { resolveGoogleCustomer, type GoogleAccountDatabase } from "../src/lib/google-account";

type Customer = NonNullable<Awaited<ReturnType<typeof resolveGoogleCustomer>>["user"]>;
const identity = { subject: "google-test-customer", email: "nuevo@kairos.test", firstName: "Cliente", lastName: "Nuevo" };
const legal = { version: "test-v1" };

function account(overrides: Partial<Customer> = {}): Customer {
  return {
    id: "existing-customer", email: identity.email, googleSubject: null, passwordHash: "existing-password-hash",
    active: true, role: "CUSTOMER", emailVerifiedAt: null, demo: false, createdAt: new Date(),
    memberSyncState: "PENDING", memberSyncedAt: null,
    profile: { userId: "existing-customer", firstName: "Nombre guardado", lastName: "Apellido guardado",
      phone: null, birthDate: null, preferredBranchId: null, favoriteBarberId: null,
      legalVersion: legal.version, legalAcceptedAt: new Date(), promotionalConsentAt: null, updatedAt: new Date() },
    ...overrides,
  };
}

function store(initial: Customer[] = [], race = false) {
  const rows = [...initial];
  const calls = { created: 0, updated: 0 };
  const database = { user: {
    async findUnique({ where }: { where: { googleSubject?: string; email?: string } }) {
      return rows.find((row) => where.googleSubject ? row.googleSubject === where.googleSubject : row.email === where.email) ?? null;
    },
    async create({ data }: { data: { email: string; googleSubject: string; passwordHash: null; emailVerifiedAt: Date; profile: { create: NonNullable<Customer["profile"]> } } }) {
      calls.created++;
      const row = account({ ...data, id: "new-customer", profile: { ...data.profile.create, userId: "new-customer" } });
      rows.push(row);
      if (race) { race = false; throw { code: "P2002" }; }
      return row;
    },
    async update({ where, data }: { where: { id: string }; data: { googleSubject: string; emailVerifiedAt: Date; profile?: { create: NonNullable<Customer["profile"]> } } }) {
      calls.updated++;
      const row = rows.find((item) => item.id === where.id)!;
      row.googleSubject = data.googleSubject;
      row.emailVerifiedAt = data.emailVerifiedAt;
      if (data.profile) row.profile = { ...data.profile.create, userId: row.id };
      return row;
    },
  } } as unknown as GoogleAccountDatabase;
  return { database, rows, calls };
}

test("Google crea una cuenta nueva con perfil y sin pedir contraseña", async () => {
  const data = store();
  const result = await resolveGoogleCustomer(identity, legal, data.database);
  assert.equal(result.error, null);
  assert.equal(result.user?.googleSubject, identity.subject);
  assert.equal(result.user?.email, identity.email);
  assert.equal(result.user?.profile?.firstName, identity.firstName);
  assert.equal(result.user?.profile?.lastName, identity.lastName);
  assert.equal(result.user?.passwordHash, null);
  assert.ok(result.user?.emailVerifiedAt);
  assert.equal(data.rows.length, 1);
});

test("volver con Google conserva la misma cuenta y no la duplica", async () => {
  const data = store();
  const first = await resolveGoogleCustomer(identity, legal, data.database);
  const second = await resolveGoogleCustomer(identity, legal, data.database);
  assert.equal(first.user?.id, second.user?.id);
  assert.equal(data.calls.created, 1);
  assert.equal(data.rows.length, 1);
});

test("Google vincula una cuenta previa del mismo correo y conserva su perfil", async () => {
  const existing = account();
  const data = store([existing]);
  const result = await resolveGoogleCustomer(identity, legal, data.database);
  assert.equal(result.user?.id, existing.id);
  assert.equal(result.user?.googleSubject, identity.subject);
  assert.equal(result.user?.passwordHash, "existing-password-hash");
  assert.equal(result.user?.profile?.firstName, "Nombre guardado");
  assert.equal(data.calls.created, 0);
});

test("una cuenta ya vinculada usa el identificador estable de Google", async () => {
  const existing = account({ googleSubject: identity.subject, emailVerifiedAt: new Date(), email: "anterior@kairos.test" });
  const data = store([existing]);
  const result = await resolveGoogleCustomer(identity, null, data.database);
  assert.equal(result.user?.id, existing.id);
  assert.equal(data.calls.created, 0);
  assert.equal(data.calls.updated, 0);
});

test("no vincula cuentas inactivas, administrativas ni vinculadas a otro Google", async () => {
  for (const [overrides, error] of [
    [{ active: false }, "inactiva"],
    [{ role: "ADMIN" }, "admin"],
    [{ googleSubject: "another-google-subject" }, "cuenta-vinculada"],
  ] as const) {
    const data = store([account(overrides)]);
    const result = await resolveGoogleCustomer(identity, legal, data.database);
    assert.equal(result.error, error);
    assert.equal(result.user, null);
    assert.equal(data.calls.created + data.calls.updated, 0);
  }
});

test("un alta nueva requiere la configuración legal existente", async () => {
  const data = store();
  const result = await resolveGoogleCustomer(identity, null, data.database);
  assert.equal(result.error, "registro-no-disponible");
  assert.equal(data.calls.created, 0);
});

test("dos altas simultáneas recuperan la cuenta creada sin duplicarla", async () => {
  const data = store([], true);
  const result = await resolveGoogleCustomer(identity, legal, data.database);
  assert.equal(result.error, null);
  assert.equal(result.user?.googleSubject, identity.subject);
  assert.equal(data.rows.length, 1);
  assert.equal(data.calls.created, 1);
});

test("repara el perfil faltante para que el usuario pueda abrir Mi club", async () => {
  const existing = account({ googleSubject: identity.subject, profile: null });
  const data = store([existing]);
  const result = await resolveGoogleCustomer(identity, legal, data.database);
  assert.equal(result.error, null);
  assert.equal(result.user?.id, existing.id);
  assert.equal(result.user?.profile?.firstName, identity.firstName);
  assert.equal(data.rows.length, 1);
});
