import Link from "next/link";
import { ActionForm, Check, Field, Select, TextArea } from "@/components/forms";
import { PageHeading } from "@/components/shell";
import { db } from "@/lib/db";
import { defaultPointBonuses, defaultPointRewards, defaultPointServiceRules, defaultPointsSettings, formatPointPrice } from "@/lib/points-catalog";
import { requireAdmin } from "@/lib/session";
import { adjustPoints, savePointBonus, savePointCampaign, savePointReward, savePointsSettings, savePointServiceRule } from "./actions";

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

function BonusForm({ bonus }: { bonus?: { id: string; action: string; points: number; displayOrder: number; active: boolean } }) {
  return <ActionForm action={savePointBonus} submit={bonus ? "Guardar bonificación" : "Agregar bonificación"}>
    <input name="id" type="hidden" value={bonus?.id ?? ""} />
    <Field name="action" label="Acción" required defaultValue={bonus?.action ?? ""} />
    <div className="field-pair"><Field name="points" label="Puntos extra" type="number" min={0} required defaultValue={bonus?.points ?? 0} /><Field name="displayOrder" label="Orden" type="number" min={0} required defaultValue={bonus?.displayOrder ?? 0} /></div>
    <Check name="active" defaultChecked={bonus?.active ?? true}>Bonificación activa</Check>
  </ActionForm>;
}

export default async function AdminPoints() {
  const admin = await requireAdmin();
  const [settings, rules, rewards, bonuses, campaigns, branches, barbers, stats] = await Promise.all([
    db.pointsSettings.findUnique({ where: { id: "main" } }),
    db.pointsServiceRule.findMany({ orderBy: { displayOrder: "asc" } }),
    db.pointsReward.findMany({ orderBy: [{ pointsCost: "asc" }, { displayOrder: "asc" }] }),
    db.pointsBonus.findMany({ orderBy: { displayOrder: "asc" } }),
    db.pointsCampaign.findMany({ include: { branch: true, barber: true, serviceRule: true }, orderBy: { createdAt: "desc" } }),
    db.branch.findMany({ where: { active: true }, orderBy: { displayOrder: "asc" } }),
    db.barber.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    Promise.all([db.pointsLedger.aggregate({ _sum: { pointsDelta: true } }), db.pointsRedemption.aggregate({ where: { status: "CONFIRMED" }, _sum: { points: true } })])
  ]);
  const currentSettings = settings ?? { pointsPerThousand: defaultPointsSettings.pointsPerThousand, validityMonths: defaultPointsSettings.validityMonths };
  const visibleRules = rules.length ? rules : defaultPointServiceRules.map((rule, index) => ({ id: `preview-${rule.slug}`, ...rule, active: true, displayOrder: index }));
  const visibleRewards = rewards.length ? rewards : defaultPointRewards.map((reward, index) => ({ id: `preview-${index}`, ...reward, description: reward.description ?? null, active: true, displayOrder: index }));
  const visibleBonuses = bonuses.length ? bonuses : defaultPointBonuses.map((bonus, index) => ({ id: `preview-${index}`, ...bonus, active: true, displayOrder: index }));
  return <section className="container page admin">
    <PageHeading kicker="Personal autorizado" title="KAIROS POINTS"><p>Configurá la fidelización, probá canjes y consultá el movimiento del programa.</p></PageHeading>
    <div className="admin-nav"><Link href="/admin">Administración general</Link><a href="#reglas">Reglas de acumulación</a><a href="#recompensas">Recompensas</a><a href="#bonificaciones">Bonificaciones</a><a href="#campanas">Campañas</a><a href="#ajustes-puntos">Ajustes</a></div>
    <div className="grid-three"><div className="panel stat"><strong>{stats[0]._sum.pointsDelta ?? 0}</strong><span>Puntos emitidos</span></div><div className="panel stat"><strong>{stats[1]._sum.points ?? 0}</strong><span>Puntos canjeados</span></div><div className="panel stat"><strong>{rules.length || 11}</strong><span>Reglas activas/configuradas</span></div></div>
    <section id="reglas" className="catalog-group"><h2>Reglas de acumulación</h2><p className="muted">La regla base actual es 1 punto cada $1.000. Estos valores se pueden modificar sin tocar el diseño.</p><details className="panel disclosure"><summary>Nueva regla</summary><RuleForm /></details>{visibleRules.map((rule) => <details className="panel disclosure" key={rule.id}><summary>{rule.name} <small>{formatPointPrice(rule.priceMinor)} · {rule.points} puntos · {rule.active ? "Activa" : "Pausada"}</small></summary><RuleForm rule={rule} /></details>)}</section>
    <section id="recompensas" className="catalog-group"><h2>KAIROS REWARDS</h2><p className="muted">Ordenadas automáticamente de menor a mayor costo. Desactivar una recompensa la oculta del simulador.</p><details className="panel disclosure"><summary>Nueva recompensa</summary><RewardForm /></details>{visibleRewards.map((reward) => <details className="panel disclosure" key={reward.id}><summary>{reward.name} <small>{reward.pointsCost} puntos · {reward.active ? "Activa" : "Pausada"}</small></summary><RewardForm reward={reward} /></details>)}</section>
    <section id="bonificaciones" className="catalog-group"><h2>Bonificaciones especiales</h2><details className="panel disclosure"><summary>Nueva bonificación</summary><BonusForm /></details>{visibleBonuses.map((bonus) => <details className="panel disclosure" key={bonus.id}><summary>{bonus.action} <small>+{bonus.points} puntos · {bonus.active ? "Activa" : "Pausada"}</small></summary><BonusForm bonus={bonus} /></details>)}</section>
    <section id="campanas" className="catalog-group"><h2>Campañas</h2><p className="muted">Podés segmentar puntos extra por sucursal, barbero, día y regla de servicio. El período queda preparado para la activación de campañas.</p><details className="panel disclosure"><summary>Nueva campaña</summary><ActionForm action={savePointCampaign} submit="Crear campaña"><Field name="name" label="Nombre" required /><TextArea name="description" label="Descripción" /><div className="field-pair"><Field name="extraPoints" label="Puntos extra" type="number" min={0} required /><Select name="weekday" label="Día de la semana"><option value="">Cualquier día</option><option value="1">Lunes</option><option value="2">Martes</option><option value="3">Miércoles</option><option value="4">Jueves</option><option value="5">Viernes</option><option value="6">Sábado</option><option value="0">Domingo</option></Select></div><div className="field-pair"><Select name="branchId" label="Sucursal"><option value="">Todas</option>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</Select><Select name="barberId" label="Barbero"><option value="">Todos</option>{barbers.map((barber) => <option key={barber.id} value={barber.id}>{barber.name}</option>)}</Select></div><Select name="serviceId" label="Regla de servicio"><option value="">Todos</option>{rules.map((rule) => <option key={rule.id} value={rule.id}>{rule.name}</option>)}</Select><Check name="active" defaultChecked>Campaña activa</Check></ActionForm></details>{campaigns.map((campaign) => <article className="panel disclosure" key={campaign.id}><strong>{campaign.name}</strong><p className="muted">+{campaign.extraPoints} puntos · {campaign.branch?.name ?? "Todas las sucursales"} · {campaign.barber?.name ?? "Todos los barberos"} · {campaign.serviceRule?.name ?? "Todos los servicios"} · {campaign.active ? "Activa" : "Pausada"}</p></article>)}</section>
    <section id="ajustes-puntos" className="grid-two"><ActionForm className="panel" action={savePointsSettings} submit="Guardar ajustes"><h2>Parámetros generales</h2><Field name="pointsPerThousand" label="Puntos cada $1.000" type="number" min={1} required defaultValue={currentSettings.pointsPerThousand} /><Field name="validityMonths" label="Vigencia (meses)" type="number" min={1} required defaultValue={currentSettings.validityMonths} /></ActionForm><ActionForm className="panel" action={adjustPoints} submit="Registrar ajuste"><h2>Ajuste manual</h2><p className="muted">Cada ajuste queda registrado con el administrador autenticado y el motivo.</p><Field name="email" label="Email del cliente" type="email" required /><Field name="pointsDelta" label="Puntos (+/-)" type="number" required /><TextArea name="note" label="Motivo" required /></ActionForm></section>
    <p className="muted">Administrador: {admin.email}. Las simulaciones de clientes no modifican este historial.</p>
  </section>;
}
