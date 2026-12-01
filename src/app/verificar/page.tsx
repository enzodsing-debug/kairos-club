import { verifyEmail } from "@/app/account-actions";
import { ActionForm } from "@/components/forms";
import { PageHeading } from "@/components/shell";

export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <section className="container page narrow">
    <PageHeading kicker="Tu cuenta" title="Verificá tu email" />
    {typeof token === "string" && /^[\w-]{43}$/.test(token)
      ? <ActionForm className="panel" action={verifyEmail} submit="Verificar email"><input type="hidden" name="token" value={token} /></ActionForm>
      : <p className="panel">El enlace es inválido.</p>}
  </section>;
}
