import Link from "next/link";
import { register } from "@/app/account-actions";
import { ActionForm, Check, Field } from "@/components/forms";
import { ProfileFields } from "@/components/profile-fields";
import { PageHeading } from "@/components/shell";
import { branchOptions } from "@/lib/catalog";
import { legalEdition } from "@/lib/legal";

export const dynamic = "force-dynamic";

export default async function Register({ searchParams }: { searchParams: Promise<{ sucursal?: string }> }) {
  const legal = legalEdition();
  const { sucursal } = await searchParams;
  const branches = legal ? await branchOptions() : [];
  const preset = branches.find((branch) => branch.id === sucursal);
  return <section className="container page narrow">
    <PageHeading kicker="Hacete miembro" title="Creá tu cuenta" />
    {legal ? <ActionForm className="panel" action={register} submit="Crear cuenta">
      {legal.version === "desarrollo-v1" && <p className="notice">Entorno de prueba. Usá datos ficticios.</p>}
      <ProfileFields branches={branches} profile={preset ? { firstName: "", lastName: "", phone: null, birthDate: null, preferredBranchId: preset.id } : undefined} />
      <Field label="Email" name="email" type="email" required autoComplete="email" maxLength={254} />
      <Field label="Contraseña (mínimo 12 caracteres)" name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" />
      <p className="muted">Leé los <Link href={legal.terms}>términos</Link> y el <Link href={legal.privacy}>aviso de privacidad</Link>.</p>
      <Check name="legal" value={legal.version} required>Acepto los términos y el aviso de privacidad.</Check>
      <Check name="marketing">Quiero recibir novedades y promociones (opcional).</Check>
    </ActionForm> : <p className="panel">El registro todavía no está habilitado.</p>}
    <p>¿Ya tenés cuenta? <Link href="/ingresar">Ingresá</Link></p>
  </section>;
}
