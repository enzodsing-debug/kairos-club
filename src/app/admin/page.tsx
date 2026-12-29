import { logout } from "@/app/account-actions";
import Link from "next/link";
import { ActionForm, Check, Field, Select, TextArea } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { baDateTime } from "@/lib/pricing";
import { requireAdmin } from "@/lib/session";
import { saveBarber, saveBranch, saveCategory, saveOffering, saveService, saveSettings } from "./catalog-actions";
import type { Barber, Branch, BranchService, Category, Service } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

function BasicFields({ row }: { row?: Pick<Category, "id" | "name" | "slug" | "displayOrder"> }) {
  return <>
    <input name="id" type="hidden" value={row?.id ?? ""} />
    <div className="field-pair">
      <Field name="name" label="Nombre" required maxLength={100} defaultValue={row?.name} />
      <Field name="slug" label="Identificador en la URL" required maxLength={90} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={row?.slug} />
    </div>
    <Field name="displayOrder" label="Orden" type="number" min={0} max={10000} defaultValue={row?.displayOrder ?? 0} required />
  </>;
}

function BranchForm({ branch }: { branch?: Branch }) {
  return <ActionForm action={saveBranch} submit={branch ? "Guardar sucursal" : "Crear sucursal"}>
    <BasicFields row={branch} />
    <TextArea name="description" label="Descripción" maxLength={1500} defaultValue={branch?.description ?? ""} />
    <Field name="address" label="Dirección" maxLength={300} defaultValue={branch?.address ?? ""} />
    <TextArea name="openingHours" label="Horarios" maxLength={500} defaultValue={branch?.openingHours ?? ""} />
    <Field name="phone" label="Teléfono" maxLength={50} defaultValue={branch?.phone ?? ""} />
    <Field name="mapsUrl" label="Enlace de Maps (HTTPS)" type="url" defaultValue={branch?.mapsUrl ?? ""} />
    <Field name="reviewUrl" label="Enlace de reseñas (HTTPS)" type="url" defaultValue={branch?.reviewUrl ?? ""} />
    <Field name="photoUrl" label="Enlace de la foto (HTTPS)" type="url" defaultValue={branch?.photoUrl ?? ""} />
    <Check name="active" defaultChecked={branch?.active}>Publicada</Check>
  </ActionForm>;
}

function BarberForm({ barber, branches }: { barber?: Barber; branches: Branch[] }) {
  return <ActionForm action={saveBarber} submit={barber ? "Guardar barbero" : "Crear barbero"}>
    <BasicFields row={barber} />
    <Select name="branchId" label="Sucursal" defaultValue={barber?.branchId ?? ""} required>
      <option value="">Elegí una sucursal</option>
      {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
    </Select>
    <TextArea name="bio" label="Presentación" maxLength={2000} defaultValue={barber?.bio ?? ""} />
    <Field name="photoUrl" label="Foto (HTTPS)" type="url" defaultValue={barber?.photoUrl ?? ""} />
    <TextArea name="specialties" label="Especialidades (una por línea)" defaultValue={barber?.specialties.join("\n") ?? ""} />
    <TextArea name="portfolioUrls" label="Fotos de trabajos (un enlace HTTPS por línea)" defaultValue={barber?.portfolioUrls.join("\n") ?? ""} />
    <Check name="active" defaultChecked={barber?.active}>Publicado</Check>
  </ActionForm>;
}

function ServiceForm({ service, categories }: { service?: Service; categories: Category[] }) {
  return <ActionForm action={saveService} submit={service ? "Guardar servicio" : "Crear servicio"}>
    <BasicFields row={service} />
    <Select name="categoryId" label="Categoría" defaultValue={service?.categoryId ?? ""} required>
      <option value="">Elegí una categoría</option>
      {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
    </Select>
    <TextArea name="description" label="Descripción" maxLength={3000} defaultValue={service?.description ?? ""} />
    <Field name="variant" label="Variante" maxLength={100} defaultValue={service?.variant ?? ""} />
    <Field name="coverUrl" label="Enlace de portada (HTTPS)" type="url" defaultValue={service?.coverUrl ?? ""} />
    <TextArea name="galleryUrls" label="Galería (un enlace HTTPS por línea, hasta 8)" defaultValue={service?.galleryUrls.join("\n")} />
    <Check name="active" defaultChecked={service?.active}>Publicado</Check>
    <Check name="bookingAvailable" defaultChecked={service?.bookingAvailable}>Admite reservas cuando se habilite el módulo</Check>
  </ActionForm>;
}

function OfferForm({ serviceId, offer, branches }: { serviceId: string; offer?: BranchService; branches: Branch[] }) {
  const amount = (value?: number | null) => value == null ? "" : (value / 100).toFixed(2);
  return <ActionForm action={saveOffering} submit="Guardar disponibilidad">
    <input name="serviceId" type="hidden" value={serviceId} />
    {offer ? <input name="branchId" type="hidden" value={offer.branchId} /> :
      <Select name="branchId" label="Sucursal" defaultValue="" required>
        <option value="">Elegí una sucursal</option>
        {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
      </Select>}
    <div className="field-pair">
      <Field name="durationMinutes" label="Duración (minutos)" type="number" min={1} max={1440} defaultValue={offer?.durationMinutes ?? ""} />
      <Field name="priceMinor" label="Precio verificado (ARS)" inputMode="decimal" defaultValue={amount(offer?.priceMinor)} />
    </div>
    <Field name="promoPriceMinor" label="Precio promocional (ARS)" inputMode="decimal" defaultValue={amount(offer?.promoPriceMinor)} />
    <div className="field-pair">
      <Field name="promoStartsAt" label="Inicio (hora de Buenos Aires)" type="datetime-local" defaultValue={baDateTime(offer?.promoStartsAt ?? null)} />
      <Field name="promoEndsAt" label="Fin (hora de Buenos Aires)" type="datetime-local" defaultValue={baDateTime(offer?.promoEndsAt ?? null)} />
    </div>
    <TextArea name="promoTerms" label="Condiciones de promoción" maxLength={1500} defaultValue={offer?.promoTerms ?? ""} />
    <Check name="active" defaultChecked={offer?.active ?? true}>Disponible en esta sucursal</Check>
    <Check name="bookingEnabled" defaultChecked={offer?.bookingEnabled}>Admite reservas cuando se habilite el módulo</Check>
  </ActionForm>;
}

export default async function Admin() {
  const admin = await requireAdmin();
  const [branches, categories, services, customers, settings, barbers] = await Promise.all([
    db.branch.findMany({ orderBy: { displayOrder: "asc" } }),
    db.category.findMany({ orderBy: { displayOrder: "asc" } }),
    db.service.findMany({ include: { branches: { include: { branch: true } } }, orderBy: { displayOrder: "asc" } }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.catalogSettings.findUnique({ where: { id: "main" } }),
    db.barber.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }] })
  ]);
  return <section className="container page admin">
    <PageHeading kicker="Personal autorizado" title="Administración">
      <p>{admin.demo ? "Cuenta de demostración · " : ""}Integración con Kairos Control sin configurar.</p>
    </PageHeading>
    <nav aria-label="Módulos" className="admin-nav"><Link href="/admin/turnos">Turnos</Link><Link href="/admin/puntos">KAIROS POINTS</Link><Link href="/admin/sorteo">Sorteo</Link><a href="#sucursales">Sucursales</a><a href="#barberos">Barberos</a><a href="#categorias">Categorías</a><a href="#servicios-admin">Servicios</a><a href="#ajustes">Ajustes</a></nav>
    <div className="grid-three">
      <Link href="/admin/clientes" className="panel stat" aria-label={`Ver ${customers} clientes registrados`}><strong>{customers}</strong><span>Clientes registrados →</span></Link>
      {[[branches.length, "Sucursales"], [services.length, "Servicios"]].map(([count, label]) =>
        <div className="panel stat" key={label}><strong>{count}</strong><span>{label}</span></div>)}
    </div>
    <section id="sucursales" className="catalog-group"><h2>Sucursales</h2>
      <details className="panel disclosure"><summary>Nueva sucursal</summary><BranchForm /></details>
      {branches.map((branch) => <details className="panel disclosure" key={branch.id}>
        <summary>{branch.name} <small>{branch.active ? "Publicada" : "Sin publicar"}</small></summary><BranchForm branch={branch} />
      </details>)}
    </section>
    <section id="barberos" className="catalog-group"><h2>Barberos</h2>
      {branches.length > 0 && <details className="panel disclosure"><summary>Nuevo barbero</summary><BarberForm branches={branches} /></details>}
      {barbers.map((barber) => <details className="panel disclosure" key={barber.id}>
        <summary>{barber.name} <small>{barber.active ? "Publicado" : "Sin publicar"}</small></summary>
        <BarberForm barber={barber} branches={branches} />
      </details>)}
    </section>
    <section id="categorias" className="catalog-group"><h2>Categorías</h2>
      <details className="panel disclosure"><summary>Nueva categoría</summary>
        <ActionForm action={saveCategory} submit="Crear categoría"><BasicFields /></ActionForm></details>
      {categories.map((category) => <details className="panel disclosure" key={category.id}><summary>{category.name}</summary>
        <ActionForm action={saveCategory} submit="Guardar categoría"><BasicFields row={category} /></ActionForm></details>)}
    </section>
    <section id="servicios-admin" className="catalog-group"><h2>Servicios</h2>
      {categories.length ? <details className="panel disclosure"><summary>Nuevo servicio</summary><ServiceForm categories={categories} /></details> :
        <p className="panel">Creá una categoría para agregar servicios.</p>}
      {services.map((service) => {
        const unassigned = branches.filter((branch) => !service.branches.some((offer) => offer.branchId === branch.id));
        return <details className="panel disclosure" key={service.id}>
          <summary>{service.name} <small>{service.active ? "Publicado" : "Sin publicar"}</small></summary>
          <ServiceForm service={service} categories={categories} />
          <section className="catalog-group"><h3>Disponibilidad y precios por sucursal</h3>
            {service.branches.map((offer) => <details className="panel disclosure" key={offer.branchId}>
              <summary>{offer.branch.name}</summary><OfferForm serviceId={service.id} offer={offer} branches={branches} />
            </details>)}
            {unassigned.length > 0 && <details className="panel disclosure"><summary>Asignar a una sucursal</summary>
              <OfferForm serviceId={service.id} branches={unassigned} />
            </details>}
          </section>
        </details>;
      })}
    </section>
    <section id="ajustes" className="catalog-group"><h2>Ajustes del catálogo</h2>
      <ActionForm className="panel" action={saveSettings} submit="Guardar texto">
        <Field name="priceLabel" label="Texto cuando no hay precio configurado" maxLength={80} required defaultValue={settings?.priceLabel ?? "Consultar precio"} />
      </ActionForm>
    </section>
    <form action={logout}><button type="submit" className="button outline">Cerrar sesión</button></form>
  </section>;
}
