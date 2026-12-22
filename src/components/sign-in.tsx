import Link from "next/link";
import { login, loginAdmin } from "@/app/account-actions";
import { ActionForm, Field, PasswordField } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { mailConfig } from "@/lib/mail";
import { GoogleAuthButton } from "@/components/google-auth-button";

export function SignIn({ admin = false, notice }: { admin?: boolean; notice?: string }) {
  return <section className="container page narrow">
    <PageHeading kicker={admin ? "Personal autorizado" : "Tu cuenta"} title={admin ? "Acceso administrativo" : "Ingresá al club"} />
    {notice && <p className="notice" role="status">{notice}</p>}
    <ActionForm className="panel" action={admin ? loginAdmin : login} submit="Ingresar">
      <Field label="Email" name="email" type="email" autoComplete="username" required maxLength={254} />
      <PasswordField label="Contraseña" name="password" autoComplete="current-password" required maxLength={128} />
    </ActionForm>
    {!admin && <GoogleAuthButton mode="login" />}
    {mailConfig() && <p><Link href="/recuperar">Olvidé mi contraseña</Link></p>}
    {admin
      ? <>
        <p>¿Es la primera configuración? <Link href="/admin/configurar">Creá el acceso administrativo</Link></p>
        <p><Link href="/ingresar">← Ingreso de usuarios</Link></p>
      </>
      : <>
        <p>¿Todavía no sos miembro? <Link href="/registro">Creá tu cuenta</Link></p>
        <p><Link href="/admin/ingresar">Acceso administrativo</Link></p>
      </>}
  </section>;
}
