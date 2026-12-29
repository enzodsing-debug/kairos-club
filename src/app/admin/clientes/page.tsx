import Link from "next/link";
import { Search } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clientes registrados | Kairos Club", robots: { index: false, follow: false } };

const pageSize = 50;

function dateOnly(value: Date | null) {
  if (!value) return "—";
  const [year, month, day] = value.toISOString().slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

function registrationDate(value: Date) {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires"
  }).format(value);
}

function pageHref(page: number, q: string) {
  const params = new URLSearchParams({ page: String(page) });
  if (q) params.set("q", q);
  return `/admin/clientes?${params.toString()}`;
}

export default async function AdminCustomers({
  searchParams
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  const admin = await requireAdmin();
  if (admin.demo) {
    return <section className="container page admin">
      <p><Link href="/admin">← Administración</Link></p>
      <h1>Clientes registrados</h1>
      <p>La lista de clientes está disponible únicamente para administradores reales.</p>
    </section>;
  }

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const requestedPage = typeof params.page === "string" && /^[1-9]\d{0,4}$/.test(params.page)
    ? Number(params.page) : 1;
  const words = q.split(/\s+/).filter(Boolean).slice(0, 5);
  const where: Prisma.UserWhereInput = {
    role: "CUSTOMER",
    ...(words.length ? {
      AND: words.map((word) => ({
        OR: [
          { email: { contains: word, mode: "insensitive" as const } },
          { profile: { is: { firstName: { contains: word, mode: "insensitive" as const } } } },
          { profile: { is: { lastName: { contains: word, mode: "insensitive" as const } } } },
          { profile: { is: { phone: { contains: word, mode: "insensitive" as const } } } }
        ]
      }))
    } : {})
  };
  const total = await db.user.count({ where });
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, pages);
  const customers = await db.user.findMany({
    where,
    select: {
      id: true, email: true, active: true, createdAt: true, googleSubject: true,
      profile: {
        select: {
          firstName: true, lastName: true, phone: true, birthDate: true,
          preferredBranch: { select: { name: true } },
          favoriteBarber: { select: { name: true } }
        }
      }
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize
  });

  return <section className="container page admin">
    <p><Link href="/admin">← Administración</Link></p>
    <h1>Clientes registrados</h1>
    <p className="muted">Consultá los datos de perfil ingresados por cada cliente. Solo el personal administrador puede ver esta lista.</p>
    <form method="get" action="/admin/clientes" className="panel" role="search">
      <label htmlFor="buscar-cliente">Buscar cliente</label>
      <div className="field-pair">
        <input id="buscar-cliente" name="q" type="search" defaultValue={q}
          placeholder="Nombre, apellido, correo o teléfono" maxLength={100}
          style={{ width: "100%", minWidth: 0, minHeight: 44, padding: ".55rem .7rem", border: "1px solid var(--border)", borderRadius: ".38rem", background: "var(--bg)" }} />
        <button className="button" type="submit"><Search aria-hidden="true" size={18} /> Buscar</button>
      </div>
    </form>
    <p><strong>{total} {total === 1 ? "cliente" : "clientes"}</strong>{q ? " encontrados" : " registrados"} · Página {page} de {pages}</p>
    <div className="panel ranking-table-wrap">
      <table className="ranking-table">
        <caption>Clientes registrados en Kairos Club</caption>
        <thead><tr>
          <th>Nombre</th><th>Apellido</th><th>Correo</th><th>Teléfono</th>
          <th>Nacimiento</th><th>Sucursal preferida</th><th>Barbero favorito</th>
          <th>Registro</th><th>Acceso</th><th>Estado</th>
        </tr></thead>
        <tbody>{customers.map((customer) => <tr key={customer.id}>
          <td>{customer.profile?.firstName || "—"}</td>
          <td>{customer.profile?.lastName || "—"}</td>
          <td>{customer.email}</td>
          <td>{customer.profile?.phone || "—"}</td>
          <td>{dateOnly(customer.profile?.birthDate ?? null)}</td>
          <td>{customer.profile?.preferredBranch?.name || "—"}</td>
          <td>{customer.profile?.favoriteBarber?.name || "—"}</td>
          <td>{registrationDate(customer.createdAt)}</td>
          <td>{customer.googleSubject ? "Google vinculado" : "Correo"}</td>
          <td>{customer.active ? "Activa" : "Inactiva"}</td>
        </tr>)}</tbody>
      </table>
      {customers.length === 0 && <p>No encontramos clientes con esa búsqueda.</p>}
    </div>
    {pages > 1 && <nav className="admin-nav" aria-label="Páginas de clientes">
      {page > 1 && <Link href={pageHref(page - 1, q)}>← Anterior</Link>}
      {page < pages && <Link href={pageHref(page + 1, q)}>Siguiente →</Link>}
    </nav>}
  </section>;
}
