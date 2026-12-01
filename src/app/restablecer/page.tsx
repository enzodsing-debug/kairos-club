import { resetPassword } from "@/app/account-actions";
import { ActionForm, Field } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import Link from "next/link";

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <section className="container page narrow">
    <PageHeading kicker="Tu cuenta" title="Restablecé tu contraseña" />
    {typeof token === "string" && /^[\w-]{43}$/.test(token)
      ? <ActionForm className="panel" action={resetPassword} submit="Cambiar contraseña">
          <input type="hidden" name="token" value={token} />
          <Field label="Nueva contraseña (mínimo 12 caracteres)" name="password" type="password" minLength={12} maxLength={128} required autoComplete="new-password" />
        </ActionForm>
      : <p className="panel">Enlace inválido. <Link href="/recuperar">Solicitá otro enlace</Link>.</p>}
  </section>;
}
