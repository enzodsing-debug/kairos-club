import { formatPointPrice, type PointServiceRule } from "@/lib/points-catalog";

const categoryOrder = ["Servicios", "Color", "Combos", "Productos"];

export function PointsInformation({ rules }: { rules: PointServiceRule[] }) {
  const groups = [...new Set([...categoryOrder, ...rules.map((rule) => rule.category)])]
    .map((category) => ({
      category,
      rules: rules.filter((rule) => rule.category === category).sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
    }))
    .filter((group) => group.rules.length > 0);

  return <div className="points-information stack">
    <section className="panel points-information-intro">
      <p className="eyebrow">Cómo funciona</p>
      <p>El valor de cada servicio o producto determina cuántos puntos recibís. La acreditación es automática después de que Kairos Caja confirma la compra.</p>
    </section>
    {groups.map((group) => <section className="stack" key={group.category}>
      <div><p className="eyebrow">Kairos Points</p><h2>{group.category}</h2></div>
      <div className="points-information-grid">
        {group.rules.map((rule) => <article className="panel points-information-card" key={rule.id}>
          <div>
            <p className="muted">{rule.category}</p>
            <h3>{rule.name}</h3>
            {rule.category === "Productos" && <p className="muted">Próximamente disponible en Kairos Club.</p>}
          </div>
          <div className="points-information-value">
            <strong>+{rule.points}</strong>
            <span>puntos</span>
            <small>{formatPointPrice(rule.priceMinor)} de referencia</small>
          </div>
        </article>)}
      </div>
    </section>)}
  </div>;
}
