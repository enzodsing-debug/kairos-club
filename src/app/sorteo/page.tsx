import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { currentUser } from "@/lib/session";

const prizes = [
  { number: "1", title: "iPhone 15", image: "/premio-iphone15-vertical.jpg" },
  { number: "2", title: "Bicicleta rodado 29", image: "/premio-bici-r29-vertical.jpg" },
  { number: "3", title: "Seis meses de cortes gratis", image: "/premio-cortes-detalle.jpg" }
];

export default async function Sorteo() {
  const user = await currentUser();
  const signedIn = Boolean(user?.profile);
  return <section className="container page narrow">
    <PageHeading kicker="Diciembre 2026" title="Sorteo Kairos Club" />
    <div className="panel stack">
      <p>Este mes sorteamos tres premios entre las personas registradas en Kairos Club.</p>
      <div className="draw-prizes-grid">
        {prizes.map((prize) => <article className="draw-prize-card" key={prize.number}>
          <div className="draw-prize-image"><img src={prize.image} alt={prize.title} /><span>{prize.number}</span></div>
          <h2>{prize.title}</h2>
        </article>)}
      </div>
      <p>Con un solo corte en el mes ya participás del sorteo de diciembre de Kairos Barbería. Mientras más servicios te hagas, más chances tenés de ganar.</p>
      <p>Cada socio registrado participa una sola vez. En Caja pueden buscarte por nombre, correo o teléfono para verificar tu registro.</p>
      <p className="muted">La fecha del sorteo, las bases y las condiciones de entrega se publicarán aquí antes de realizarlo.</p>
      {signedIn ? <Link className="button primary" href="/club#historial-servicios">Ver historial de mis servicios</Link> : <Link className="button primary" href="/registro">Crear mi cuenta</Link>}
      {!signedIn && <p>¿Ya sos socio? <Link href="/ingresar">Ingresá a tu cuenta</Link>.</p>}
    </div>
  </section>;
}
