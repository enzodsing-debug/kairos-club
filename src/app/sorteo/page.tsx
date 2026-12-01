import Link from "next/link";
import { PageHeading } from "@/components/shell";

const prizes = ["iPhone 15", "Bicicleta rodado 29", "Seis meses de cortes gratis"];

export default function Sorteo() {
  return <section className="container page narrow">
    <PageHeading kicker="Diciembre 2026" title="Sorteo Kairos Club" />
    <div className="panel stack">
      <p>Este mes sorteamos tres premios entre las personas registradas en Kairos Club.</p>
      <ol>{prizes.map((prize) => <li key={prize}>{prize}</li>)}</ol>
      <p>Cada socio registrado participa una sola vez. En Caja pueden buscarte por nombre, correo o teléfono para verificar tu registro.</p>
      <p className="muted">La fecha del sorteo, las bases y las condiciones de entrega se publicarán aquí antes de realizarlo.</p>
      <Link className="button primary" href="/registro">Crear mi cuenta</Link>
      <p>¿Ya sos socio? <Link href="/ingresar">Ingresá a tu cuenta</Link>.</p>
    </div>
  </section>;
}
