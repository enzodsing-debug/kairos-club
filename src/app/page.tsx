import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, CalendarDays, MapPin, Smartphone } from "lucide-react";
import { PrizeCarousel } from "@/components/prize-carousel";

const actions = [
  { title: "Reservá tu turno", subtitle: "Elegí sucursal, barbero y horario.", href: "/turnos", icon: CalendarDays },
  { title: "Sucursales", subtitle: "Encontrá tu Kairos más cerca.", href: "/sucursales", icon: MapPin },
  { title: "Instalá Kairos Club", subtitle: "Accedé desde la pantalla de inicio.", href: "/instalar", icon: Smartphone }
];

export default function Home() {
  return <>
    <section className="container landing" aria-labelledby="landing-title">
      <div className="hero reveal reveal-hero">
        <div className="hero-copy reveal reveal-copy">
          <p className="eyebrow"><span /> El club de Kairos Barbería</p>
          <h1 id="landing-title">Sorteo<br /><em>fin de año.</em></h1>
          <p>Participá del gran sorteo Kairos. Es fácil: realizate un servicio en cualquiera de nuestras tres sucursales y registrate en Kairos Club.</p>
          <p className="hero-detail">Mientras más servicios tengas realizados en Kairos Barbería, más chances tenés de ganar.</p>
          <div className="hero-actions">
            <Link href="/registro" className="button primary">Registrarme para participar <ArrowUpRight size={18} aria-hidden /></Link>
            <Link href="/sorteo" className="button outline">Ver premios</Link>
          </div>
        </div>
        <div className="hero-prizes reveal reveal-prizes"><p className="eyebrow">Premios</p><PrizeCarousel /></div>
      </div>
      <p className="draw-disclaimer">Se sortea el 29 de diciembre. Se anunciará en nuestras redes sociales.</p>
    </section>
    <section className="container home-actions" aria-label="Explorá Kairos">
      {actions.map(({ title, subtitle, href, icon: Icon }) => <Link className="action-card reveal" href={href} key={href}>
        <Icon className="accent" size={23} aria-hidden />
        <div><h2>{title}</h2><p>{subtitle}</p></div><ArrowUpRight size={18} className="card-arrow" aria-hidden />
      </Link>)}
    </section>
  </>;
}
