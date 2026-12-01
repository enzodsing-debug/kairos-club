import { saveProfile } from "@/app/account-actions";
import { ActionForm, Check } from "@/components/forms";
import { ProfileFields } from "@/components/profile-fields";
import { PageHeading } from "@/components/shell";
import { branchOptions } from "@/lib/catalog";
import { requireCustomer } from "@/lib/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Profile() {
  const user = await requireCustomer();
  const [branches, barbers] = await Promise.all([branchOptions(), db.barber.findMany({ where: { active: true, branch: { active: true } }, include: { branch: { select: { name: true } } }, orderBy: { name: "asc" } })]);
  return <section className="container page narrow">
    <PageHeading kicker="Mi club" title="Tu perfil"><p>{user.email}</p></PageHeading>
    <ActionForm className="panel" action={saveProfile} submit="Guardar perfil">
      <ProfileFields branches={branches} barbers={barbers} profile={user.profile} />
      <Check name="marketing" defaultChecked={!!user.profile.promotionalConsentAt}>Quiero recibir novedades y promociones.</Check>
    </ActionForm>
  </section>;
}
