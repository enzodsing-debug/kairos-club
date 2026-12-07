"use client";

import { useMemo, useState } from "react";
import { formatPointPrice, type PointReward, type PointServiceRule } from "@/lib/points-catalog";

type Bonus = { id: string; action: string; points: number };

export function PointsSimulator({ initialBalance, rules, rewards, bonuses }: { initialBalance: number; rules: PointServiceRule[]; rewards: PointReward[]; bonuses: Bonus[] }) {
  const [initialPoints, setInitialPoints] = useState(String(initialBalance));
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [redeemed, setRedeemed] = useState<string[]>([]);
  const [monthlyCuts, setMonthlyCuts] = useState("1");
  const [customCuts, setCustomCuts] = useState("5");
  const [extraProduct, setExtraProduct] = useState("");
  const basePoints = Number(initialPoints) || 0;
  const selected = rules.filter((rule) => (quantities[rule.id] ?? 0) > 0);
  const earnedPoints = selected.reduce((sum, rule) => sum + (quantities[rule.id] ?? 0) * (overrides[rule.id] ?? rule.points), 0);
  const totalSpend = selected.reduce((sum, rule) => sum + (quantities[rule.id] ?? 0) * rule.priceMinor, 0);
  const simulatedBalance = Math.max(0, basePoints + earnedPoints - redeemed.reduce((sum, id) => sum + (rewards.find((reward) => reward.id === id)?.pointsCost ?? 0), 0));
  const frequencyCuts = monthlyCuts === "custom" ? Math.max(0, Number(customCuts) || 0) : Number(monthlyCuts);
  const haircut = rules.find((rule) => rule.slug === "corte") ?? rules[0];
  const monthlyExtra = rules.find((rule) => rule.slug === extraProduct);
  const monthlyPoints = frequencyCuts * (haircut?.points ?? 0) + (monthlyExtra?.points ?? 0);
  const monthlySpend = frequencyCuts * (haircut?.priceMinor ?? 0) + (monthlyExtra?.priceMinor ?? 0);

  const rewardProgress = useMemo(() => rewards.map((reward) => {
    const percent = Math.min(100, Math.round((simulatedBalance / reward.pointsCost) * 100));
    return { reward, percent, missing: Math.max(0, reward.pointsCost - simulatedBalance), available: simulatedBalance >= reward.pointsCost };
  }), [rewards, simulatedBalance]);

  function setQuantity(id: string, next: number) {
    setQuantities((current) => ({ ...current, [id]: Math.max(0, next) }));
  }

  function reset() {
    setInitialPoints(String(initialBalance));
    setQuantities({});
    setOverrides({});
    setRedeemed([]);
  }

  return <div className="points-tool stack">
    <section className="panel stack points-balance-card">
      <div><p className="eyebrow">KAIROS POINTS</p><h2>Simulador de puntos</h2><p className="muted">Probá consumos y canjes sin modificar el saldo real de tu cuenta.</p></div>
      <div className="field"><label htmlFor="initial-points">Puntos acumulados</label><input id="initial-points" type="number" min={0} value={initialPoints} onChange={(event) => setInitialPoints(event.target.value)} /></div>
      <div className="points-summary"><div><span>Puntos iniciales</span><strong>{basePoints}</strong></div><div><span>Nuevos puntos</span><strong>{earnedPoints}</strong></div><div><span>Saldo simulado</span><strong>{simulatedBalance}</strong></div><div><span>Consumo</span><strong>{formatPointPrice(totalSpend)}</strong></div></div>
    </section>
    <section className="stack"><div><h2>Simulá tus consumos</h2><p className="muted">Ajustá la cantidad y, si necesitás probar escenarios, cambiá manualmente los puntos asignados.</p></div><div className="points-services-grid">{rules.map((rule) => <article className="panel points-service-row" key={rule.id}><div><strong>{rule.name}</strong><p className="muted">{rule.category} · {formatPointPrice(rule.priceMinor)} · {overrides[rule.id] ?? rule.points} puntos</p></div><div className="points-service-controls"><button type="button" className="quantity-button" aria-label={`Restar ${rule.name}`} onClick={() => setQuantity(rule.id, (quantities[rule.id] ?? 0) - 1)}>−</button><output aria-label={`Cantidad de ${rule.name}`}>{quantities[rule.id] ?? 0}</output><button type="button" className="quantity-button" aria-label={`Sumar ${rule.name}`} onClick={() => setQuantity(rule.id, (quantities[rule.id] ?? 0) + 1)}>+</button></div><label className="points-override">Puntos por unidad<input type="number" min={0} value={overrides[rule.id] ?? rule.points} onChange={(event) => setOverrides((current) => ({ ...current, [rule.id]: Math.max(0, Number(event.target.value) || 0) }))} /></label></article>)}</div><button type="button" className="button outline" onClick={reset}>Reiniciar simulación</button></section>
    <section className="stack"><div><p className="eyebrow">KAIROS REWARDS</p><h2>Elegí tu recompensa</h2><p className="muted">El canje simulado descuenta puntos solo dentro de esta pantalla.</p></div><div className="points-rewards-grid">{rewardProgress.map(({ reward, percent, missing, available }) => <article className={`panel reward-card ${available ? "reward-ready" : ""}`} key={reward.id}><div className="reward-card-heading"><div><strong>{reward.name}</strong><p className="muted">{reward.description}</p></div><span>{reward.pointsCost} pts</span></div><div className="progress-track" role="progressbar" aria-label={`Progreso para ${reward.name}`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }} /></div><div className="reward-card-footer"><span>{available ? "Disponible" : `Faltan ${missing} puntos`}</span><button type="button" className="button primary" disabled={!available || redeemed.includes(reward.id)} onClick={() => setRedeemed((current) => [...current, reward.id])}>{redeemed.includes(reward.id) ? "Canje simulado" : "Simular canje"}</button></div></article>)}</div>{redeemed.length > 0 && <button type="button" className="button outline" onClick={() => setRedeemed((current) => current.slice(0, -1))}>Deshacer último canje</button>}</section>
    <section className="stack"><div><p className="eyebrow">PLANIFICADOR</p><h2>Frecuencia de visitas</h2><p className="muted">Estimá cuánto tardarías en alcanzar cada recompensa.</p></div><div className="panel stack"><div className="field-pair"><label className="field"><span>Cortes por mes</span><select value={monthlyCuts} onChange={(event) => setMonthlyCuts(event.target.value)}><option value="1">1 corte mensual</option><option value="2">2 cortes mensuales</option><option value="3">3 cortes mensuales</option><option value="4">4 cortes mensuales</option><option value="custom">Cantidad personalizada</option></select></label>{monthlyCuts === "custom" ? <label className="field"><span>Cantidad</span><input type="number" min={0} value={customCuts} onChange={(event) => setCustomCuts(event.target.value)} /></label> : <label className="field"><span>Consumo adicional</span><select value={extraProduct} onChange={(event) => setExtraProduct(event.target.value)}><option value="">Sin adicional</option>{rules.filter((rule) => rule.slug !== "corte").map((rule) => <option key={rule.id} value={rule.slug}>{rule.name}</option>)}</select></label>}</div><div className="points-summary"><div><span>Puntos por mes</span><strong>{monthlyPoints}</strong></div><div><span>Puntos por año</span><strong>{monthlyPoints * 12}</strong></div><div><span>Consumo mensual</span><strong>{formatPointPrice(monthlySpend)}</strong></div></div><div className="frequency-rewards">{rewards.map((reward) => <p key={reward.id}><span>{reward.name}</span><strong>{monthlyPoints > 0 ? `${Math.ceil(reward.pointsCost / monthlyPoints)} ${Math.ceil(reward.pointsCost / monthlyPoints) === 1 ? "mes" : "meses"}` : "—"}</strong></p>)}</div></div></section>
    {bonuses.length > 0 && <section className="panel stack"><h2>Bonificaciones disponibles</h2><div className="bonus-list">{bonuses.map((bonus) => <p key={bonus.id}><span>{bonus.action}</span><strong>+{bonus.points} pts</strong></p>)}</div></section>}
    <p className="muted points-legal">Los puntos son personales, no se convierten en dinero y las simulaciones no alteran saldos reales. Los canjes reales deben validarse en caja.</p>
  </div>;
}
