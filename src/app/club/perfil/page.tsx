import { saveProfile } from "@/app/account-actions";
import { ActionForm, Check } from "@/components/forms";
import { ProfileFields } from "@/components/profile-fields";
import { PageHeading } from "@/components/shell";
import { branchOptions } from "@/lib/catalog";
import { requireCustomer } from "@/lib/session";
import { db } from "@/lib/db";
import { googleAuthConfigured } from "@/lib/google-auth";

export const dynamic = "force-dynamic";

export default async function Profile({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const user = await requireCustomer();
  const { google } = await searchParams;
  const googleMessages: Record<string, string> = {
    vinculada: "Google quedó vinculado a tu cuenta. Conservás tu socio, puntos e historial.",
    cancelado: "Cancelaste la vinculación con Google. Tu cuenta sigue igual.",
    "google-otra-cuenta": "Esa cuenta Google ya está vinculada a otro perfil de Kairos Club. Elegí otra cuenta de Google.",
    "cuenta-vinculada": "Este perfil ya tiene otra cuenta de Google vinculada.",
    "no-configurado": "La vinculación con Google todavía no está disponible.",
    "completar-apellido": "Google no nos compartió tu apellido. Completalo y guardá tu perfil para que tu nombre figure correctamente.",
    error: "No pudimos vincular Google. Intentá nuevamente.",
  };
  const [branches, barbers] = await Promise.all([branchOptions(), db.barber.findMany({ where: { active: true, branch: { active: true } }, include: { branch: { select: { name: true } } }, orderBy: { name: "asc" } })]);
  return <section className="container page narrow">
    <PageHeading kicker="Mi club" title="Tu perfil"><p>{user.email}</p></PageHeading>
    {google && <p className={google === "vinculada" ? "form-success" : "notice"} role="status">{googleMessages[google] ?? googleMessages.error}</p>}
    <section className="panel stack" aria-labelledby="google-account-title">
      <h2 id="google-account-title">Acceso con Google</h2>
      {user.googleSubject ? <p className="form-success">Tu cuenta ya está vinculada con Google. Podés usarlo para ingresar a este mismo perfil.</p> : <>
        <p>Vinculá Google y conservá tu número de socio, puntos, servicios y reservas.</p>
        {googleAuthConfigured() ? <a className="button outline google-auth-button" href="/api/auth/google?mode=link"><span className="google-mark" aria-hidden>G</span>Vincular con Google</a> : <p className="muted">La vinculación con Google todavía no está disponible.</p>}
      </>}
    </section>
    <ActionForm className="panel" action={saveProfile} submit="Guardar perfil">
      <ProfileFields branches={branches} barbers={barbers} profile={user.profile} />
      <Check name="marketing" defaultChecked={!!user.profile.promotionalConsentAt}>Quiero recibir novedades y promociones.</Check>
    </ActionForm>
  </section>;
}
