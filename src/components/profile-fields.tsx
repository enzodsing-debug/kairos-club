import { Field, Select } from "./forms";

type ProfileValues = { firstName: string; lastName: string; phone: string | null; birthDate: Date | null; preferredBranchId: string | null; favoriteBarberId?: string | null };
export function ProfileFields({ branches, barbers = [], profile, showPreferences = true }: { branches: { id: string; name: string }[]; barbers?: { id: string; name: string; branchId: string; branch: { name: string } }[]; profile?: ProfileValues; showPreferences?: boolean }) {
  return <>
    <div className="field-pair">
      <Field name="firstName" label="Nombre" required maxLength={70} autoComplete="given-name" defaultValue={profile?.firstName} />
      <Field name="lastName" label="Apellido" required maxLength={70} autoComplete="family-name" defaultValue={profile?.lastName} />
    </div>
    <Field name="phone" label={showPreferences ? "Teléfono (opcional)" : "Teléfono"} type="tel" maxLength={35} autoComplete="tel" required={!showPreferences} defaultValue={profile?.phone ?? ""} />
    <Field name="birthDate" label={showPreferences ? "Fecha de nacimiento (opcional)" : "Fecha de nacimiento"} type="date" min="1900-01-01"
      autoComplete="bday" max={new Date().toISOString().slice(0, 10)} required={!showPreferences} defaultValue={profile?.birthDate?.toISOString().slice(0, 10)} />
    {showPreferences && <>
      <Select name="preferredBranchId" label="Sucursal preferida (opcional)" defaultValue={branches.some(b => b.id === profile?.preferredBranchId) ? profile?.preferredBranchId ?? "" : ""}>
        <option value="">Sin preferencia</option>
        {branches.map((branch) => <option value={branch.id} key={branch.id}>{branch.name}</option>)}
      </Select>
      <Select name="favoriteBarberId" label="Barbero favorito (opcional)" defaultValue={barbers.some(b => b.id === profile?.favoriteBarberId) ? profile?.favoriteBarberId ?? "" : ""}>
        <option value="">Sin preferencia</option>
        {barbers.map((barber) => <option value={barber.id} key={barber.id}>{barber.name} · {barber.branch.name}</option>)}
      </Select>
    </>}
  </>;
}
