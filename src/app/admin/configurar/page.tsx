import Link from "next/link";
import { ActionForm } from "@/components/forms";
import { PasswordField, Field } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { registerFirstAdmin } from "./actions";

export const dynamic = "force-dynamic";

export default function ConfigureAdmin() {
  return <section className="container page narrow">
    <PageHeading kicker="Configuración inicial" title="Crear acceso administrativo">
      <p>Definí el email y la contraseña que usarás para ingresar al control interno de KAIROS CLUB.</p>
    </PageHeading>
    <ActionForm className="panel" action={registerFirstAdmin} submit="Crear administrador">
      <Field label="Email administrativo" name="email" type="email" required autoComplete="username" maxLength={254} />
      <PasswordField label="Contraseña (mínimo 12 caracteres)" name="password" required minLength={12} maxLength={128} autoComplete="new-password" />
      <PasswordField label="Repetir contraseña" name="passwordConfirmation" required minLength={12} maxLength={128} autoComplete="new-password" />
      <p className="muted">Esta opción funciona únicamente si todavía no existe ningún administrador activo. Después de crear la cuenta, queda cerrada.</p>
    </ActionForm>
    <p><Link href="/admin/ingresar">← Volver al acceso administrativo</Link></p>
  </section>;
}
