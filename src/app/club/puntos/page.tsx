import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { PointsSimulator } from "@/components/points-simulator";
import { getPointsConfiguration, getPointsSnapshot } from "@/lib/points";
import { requireCustomer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ClubPoints() {
  const { id, profile } = await requireCustomer();
  const [snapshot, config] = await Promise.all([getPointsSnapshot(id), getPointsConfiguration()]);
  return <section className="container page">
    <Link href="/club" className="back-link">← Volver a Mi club</Link>
    <PageHeading kicker="Ser parte tiene sus privilegios" title="KAIROS POINTS"><p>Acumulá puntos en cualquiera de nuestras sucursales y elegí tus propias recompensas.</p></PageHeading>
    <div className="panel points-real-balance"><div><p className="eyebrow">Saldo real de {profile.firstName}</p><strong>{snapshot.balance}</strong><span>puntos disponibles</span></div><p className="muted">Tus servicios se incorporan al historial cuando la caja confirma el cobro.</p></div>
    <PointsSimulator initialBalance={snapshot.balance} rules={config.rules} rewards={config.rewards} bonuses={config.bonuses} />
  </section>;
}
