import { expect, test } from "@playwright/test";

const password = "KairosDemo-2026!";

test.setTimeout(60_000);

test("registro, acceso, perfil privado y autorización entre roles", async ({ page }) => {
  const email = `prueba-${Date.now()}@kairos.test`;
  await page.goto("/club");
  await expect(page).toHaveURL(/ingresar$/);
  await page.goto("/registro");
  await page.getByLabel("Nombre", { exact: true }).fill("Mar");
  await page.getByLabel("Apellido").fill("Prueba");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Teléfono", { exact: true }).fill("1123456789");
  await page.getByLabel("Fecha de nacimiento", { exact: true }).fill("15/06/1995");
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill(password);
  await page.getByLabel(/Acepto los términos/).check();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/ingresar\?alta=1$/);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: "Hola, Mar." })).toBeVisible();
  await page.getByRole("link", { name: "Editar perfil" }).click();
  await page.getByLabel(/Sucursal preferida/).selectOption({ label: "Kairos Los Troncos" });
  await page.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(page.getByRole("status")).toHaveText("Tu perfil se guardó.");
  await page.goto("/club");
  await expect(page.getByText("Kairos Los Troncos")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/admin\/ingresar$/);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("Email o contraseña incorrectos.");
  await page.goto("/club");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/club");
  await expect(page).toHaveURL(/ingresar$/);
});

test("administración puede publicar un servicio y asignar su sucursal", async ({ page }) => {
  await page.goto("/admin/ingresar");
  await page.getByLabel("Email").fill("admin@kairos.test");
  await page.getByRole("textbox", { name: "Contraseña", exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: "Administración", exact: true })).toBeVisible();
  const adminArea = page.locator("#servicios-admin");
  const name = `Servicio de prueba ${Date.now()}`;
  const slug = name.toLowerCase().replaceAll(" ", "-");
  await adminArea.getByText("Nuevo servicio", { exact: true }).click();
  const create = adminArea.locator("details").filter({ has: page.getByText("Nuevo servicio", { exact: true }) }).first();
  await create.getByLabel("Nombre", { exact: true }).fill(name);
  await create.getByLabel("Identificador en la URL").fill(slug);
  await create.getByLabel("Categoría").selectOption({ label: "Cortes" });
  await create.getByLabel("Publicado", { exact: true }).check();
  await create.getByRole("button", { name: "Crear servicio" }).click();
  const edit = adminArea.locator("details").filter({ hasText: name }).first();
  await edit.getByText(name, { exact: false }).first().click();
  await edit.getByText("Asignar a una sucursal", { exact: true }).click();
  await edit.getByLabel("Sucursal", { exact: true }).selectOption({ label: "Kairos Pacheco 1" });
  await edit.getByLabel("Duración (minutos)").fill("30");
  await edit.getByRole("button", { name: "Guardar disponibilidad" }).click();
  await expect(edit.getByText("Kairos Pacheco 1", { exact: true }).first()).toBeVisible();
  await page.goto(`/servicios/${slug}`);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("30 min aprox.")).toBeVisible();
  await expect(page.getByText("Consultar precio")).toBeVisible();
});

test("portada adaptable, manifest, iconos y fallback offline", async ({ page, request, context }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Sorteo.*fin de año/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Registrarme para participar/i })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBeTruthy();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBeTruthy();
  await context.setOffline(true);
  await page.goto("/servicios");
  await expect(page.getByRole("heading", { name: "Estás sin conexión." })).toBeVisible();
  await context.setOffline(false);
});
