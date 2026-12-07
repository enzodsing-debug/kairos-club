import Link from "next/link";
import { ActionForm, Check, Field, TextArea } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { defaultPointRewards, defaultPointServiceRules, defaultPointsSettings, formatPointPrice } from "@/lib/points-catalog";
import { requireAdmin } from "@/lib/session";
import { reconcileAllPoints, savePointReward, savePointsSettings, savePointServiceRule } from "./actions";

function RuleForm({ rule }: { rule?: { id: string; slug: string; name: string; category: string; priceMinor: number; points: number; displayOrder: number; active: boolean } }) {
  return <ActionForm action={savePointServiceRule} submit={rule ? "Guardar regla" : "Agregar servicio o producto"}>
    <input name="id" type="hidden" value={rule?.id ?? ""} />
    <div className="field-pair"><Field name="name" label="Servicio o producto" required defaultValue={rule?.name ?? ""} /><Field name="slug" label="Identificador" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={rule?.slug ?? ""} /></div>
    <div className="field-pair"><Field name="category" label="Grupo" required defaultValue={rule?.category ?? "Servicios"} /><Field name="price" label="Precio base (ARS)" inputMode="decimal" required defaultValue={rule ? (rule.priceMinor / 100).toFixed(2) : ""} /></div>
    <div className="field-pair"><Field name="points" label="Puntos que otorga" type="number" min={0} required defaultValue={rule?.points ?? 0} /><Field name="displayOrder" label="Orden" type="number" min={0} required defaultValue={rule?.displayOrder ?? 0} /></div>
    <Check name="active" defaultChecked={rule?.active ?? true}>Regla activa</Check>
  </ActionForm>;
}

function RewardForm({ reward }: { reward?: { id: string; name: string; description: string | null; pointsCost: number; displayOrder: number; active: boolean } }) {
  return <ActionForm action={savePointReward} submit={reward ? "Guardar recompensa" : "Agregar recompensa"}>
    <input name="id" type="hidden" value={reward?.id ?? ""} />
    <Field name="name" label="Nombre del premio" required defaultValue={reward?.name ?? ""} />
    <TextArea name="description" label="Descripción" defaultValue={reward?.description ?? ""} />
    <div className="field-pair"><Field name="pointsCost" label="Puntos necesarios" type="number" min={1} required defaultValue={reward?.pointsCost ?? 0} /><Field name="displayOrder" label="Orden" type="number" min={0} required defaultValue={reward?.displayOrder ?? 0} /></div>
    <Check name="active" defaultChecked={reward?.active ?? true}>Recompensa activa</Check>
  </ActionForm>;
}

export default async function AdminPoints() {
  const admin = await requireAdmin();
  const [settings, rules, rewards, stats] = await Promise.all([
    db.pointsSettings.findUnique({ where: { id: "main" } }),
    db.pointsServiceRule.findMany({ orderBy: { displayOrder: "asc" } }),
    db.pointsReward.findMany({ orderBy: [{ pointsCost: "asc" }, { displayOrder: "asc" }] }),
    Promise.all([db.pointsLedger.aggregate({ _sum: { pointsDelta: true } }), db.pointsRedemption.aggregate({ where: { status: "CONFIRMED" }, _sum: { points: true } })])
  ]);
  const currentSettings = settings ?? { pointsPerThousand: defaultPointsSettings.pointsPerThousand, validityMonths: defaultPointsSettings.validityMonths };
  const visibleRules = rules.length ? rules : defaultPointServiceRules.map((rule, index) => ({ id: `preview-${rule.slug}`, ...rule, active: true, displayOrder: index }));
  const visibleRewards = rewards.length ? rewards : defaultPointRewards.map((reward, index) => ({ id: `preview-${index}`, ...reward, description: reward.description ?? null, active: true, displayOrder: index }));
  return <section className="container page admin">
    <PageHeading kicker="Personal autorizado" title="KAIROS POINTS"><p>Configurá las reglas de servicios y productos, consultá el movimiento y reconciliá los puntos con Kairos Caja.</p></PageHeading>
    <div className="admin-nav"><Link href="/admin">Administración general</Link><a href="#reglas">Reglas de acumulación</a><a href="#recompensas">Recompensas</a><a href="#ajustes-puntos">Ajustes</a></div>
    <div className="grid-three"><div className="panel stat"><strong>{stats[0]._sum.pointsDelta ?? 0}</strong><span>Puntos emitidos</span></div><div className="panel stat"><strong>{stats[1]._sum.points ?? 0}</strong><span>Puntos canjeados</span></div><div className="panel stat"><strong>{rules.length || 11}</strong><span>Reglas activas/configuradas</span></div></div>
    <section className="panel stack"><h2>Reconciliar puntos</h2><p className="muted">Verifica cada cuenta contra los servicios y productos confirmados en Kairos Caja, elimina historiales que ya no existen y retira movimientos de puntos que no provienen de una operación válida.</p><ActionForm action={reconcileAllPoints} submit="Reconciliar todas las cuentas" /></section>
    <section id="reglas" className="catalog-group"><h2>Reglas de acumulación</h2><p className="muted">La regla base actual es 1 punto cada $1.000. Estos valores se pueden modificar sin tocar el diseño.</p><details className="panel disclosure"><summary>Nueva regla</summary><RuleForm /></details>{visibleRules.map((rule) => <details className="panel disclosure" key={rule.id}><summary>{rule.name} <small>{formatPointPrice(rule.priceMinor)} · {rule.points} puntos · {rule.active ? "Activa" : "Pausada"}</small></summary><RuleForm rule={rule} /></details>)}</section>
    <section id="ajustes-puntos" className="grid-two"><ActionForm className="panel" action={savePointsSettings} submit="Guardar ajustes"><h2>Parámetros generales</h2><Field name="pointsPerThousand" label="Puntos cada $1.000" type="number" min={1} required defaultValue={currentSettings.pointsPerThousand} /><Field name="validityMonths" label="Vigencia (meses)" type="number" min={1} required defaultValue={currentSettings.validityMonths} /></ActionForm><div className="panel"><h2>Emisión de puntos</h2><p className="muted">Los ajustes manuales, bonificaciones y campañas están desactivados. Solo se acreditan servicios y productos confirmados en Kairos Caja.</p></div></section>
    <p className="muted">Administrador: {admin.email}. La reconciliación mantiene únicamente operaciones confirmadas.</p>
  </section>;
}
