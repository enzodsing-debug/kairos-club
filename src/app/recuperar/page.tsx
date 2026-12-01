import { requestReset } from "@/app/account-actions";
import { ActionForm, Field } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { mailConfig } from "@/lib/mail";

export const dynamic = "force-dynamic";

export default function Recovery() {
  return <section className="container page narrow">
    <PageHeading kicker="Tu cuenta" title="Recuperá el acceso" />
    {mailConfig() ? <ActionForm className="panel" action={requestReset} submit="Enviar enlace">
      <Field label="Email" type="email" name="email" required autoComplete="email" maxLength={254} />
    </ActionForm> : <p className="panel">La recuperación por email todavía no está habilitada.</p>}
  </section>;
}
