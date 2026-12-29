"use client";

import { useMemo, useState } from "react";

type RecordItem = {
  id: string;
  transactionNumber: string | null;
  serviceName: string;
  kind: string;
  quantity: number;
  branchName: string;
  barberName: string | null;
  performedAt: string;
  performedTime: string | null;
  paymentMethod: string | null;
  pointsEarned: number | null;
};

const monthLabel = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });
const dateLabel = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function ServiceHistory({ records }: { records: RecordItem[] }) {
  const months = useMemo(() => [...new Set(records.map((record) => record.performedAt.slice(0, 7)))], [records]);
  const [selectedMonth, setSelectedMonth] = useState(months[0] ?? "");
  const monthRecords = records.filter((record) => record.performedAt.startsWith(selectedMonth));
  const totalServices = monthRecords.reduce((total, record) => total + record.quantity, 0);
  const totalPoints = monthRecords.reduce((total, record) => total + Math.max(0, record.pointsEarned ?? 0), 0);

  return <section className="stack" id="historial-servicios">
    <div><h2>Historial de mis servicios</h2><p className="muted">Cada registro se actualiza cuando Caja confirma la operación.</p></div>
    {!records.length ? <p className="panel">Todavía no tenés servicios realizados registrados.</p> : <>
      <div className="month-tabs" role="tablist" aria-label="Meses con servicios">{months.map((month) => <button key={month} type="button" className={selectedMonth === month ? "active" : ""} onClick={() => setSelectedMonth(month)}>{monthLabel.format(new Date(`${month}-01T00:00:00Z`))}</button>)}</div>
      <div className="service-history-summary"><strong>{totalServices}</strong><span>{totalServices === 1 ? "servicio" : "servicios"} en {selectedMonth ? monthLabel.format(new Date(`${selectedMonth}-01T00:00:00Z`)) : "el mes"} · +{totalPoints.toLocaleString("es-AR")} pts acreditados</span></div>
      <div className="stack">{monthRecords.map((record) => <article className="panel service-history-row" key={record.id}>
        <div>
          <strong>{record.kind === "PRODUCT" ? "Producto · " : ""}{record.quantity > 1 ? `${record.quantity} × ` : ""}{record.serviceName}</strong>
          <p>{record.branchName}{record.barberName ? ` · ${record.barberName}` : ""}{record.performedTime ? ` · ${record.performedTime.slice(0, 5)} h` : ""}</p>
          {record.paymentMethod && <p className="muted">Medio de pago: {record.paymentMethod}</p>}
          <p className="service-history-points">{record.pointsEarned === null ? "Puntos: sin acreditación registrada" : `+${record.pointsEarned.toLocaleString("es-AR")} pts acreditados`}</p>
        </div>
        <time dateTime={record.performedAt}>{dateLabel.format(new Date(`${record.performedAt}T00:00:00Z`))}</time>
      </article>)}</div>
    </>}
  </section>;
}
