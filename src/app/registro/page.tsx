import Link from "next/link";
import { register } from "@/app/account-actions";
import { ActionForm, Check, Field, PasswordField } from "@/components/forms";
import { ProfileFields } from "@/components/profile-fields";
import { PageHeading } from "@/components/shell";
import { legalEdition } from "@/lib/legal";
import { GoogleAuthButton } from "@/components/google-auth-button";

export const dynamic = "force-dynamic";

export default async function Register() {
  const legal = legalEdition();
  return <section className="container page narrow">
    <PageHeading kicker="Hacete miembro" title="Creá tu cuenta" />
    {legal ? <ActionForm className="panel" action={register} submit="Crear cuenta">
      {legal.version === "desarrollo-v1" && <p className="notice">Entorno de prueba. Usá datos ficticios.</p>}
      <ProfileFields branches={[]} showPreferences={false} />
      <Field label="Email" name="email" type="email" required autoComplete="email" maxLength={254} />
      <PasswordField label="Contraseña" name="password" required maxLength={128} autoComplete="new-password" />
      <p className="muted">Leé los <Link href={legal.terms}>términos</Link> y el <Link href={legal.privacy}>aviso de privacidad</Link>.</p>
      <Check name="legal" value={legal.version} required>Acepto los términos y el aviso de privacidad.</Check>
      <Check name="marketing">Quiero recibir novedades y promociones (opcional).</Check>
    </ActionForm> : <p className="panel">El registro todavía no está habilitado.</p>}
    <GoogleAuthButton mode="signup" />
    <p>¿Ya tenés cuenta? <Link href="/ingresar">Ingresá</Link></p>
  </section>;
}
