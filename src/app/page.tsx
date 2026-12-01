import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, CalendarDays, MapPin, Smartphone } from "lucide-react";

const actions = [
  { title: "Reservá tu turno", subtitle: "Elegí sucursal, barbero y horario.", href: "/turnos", icon: CalendarDays },
  { title: "Sucursales", subtitle: "Encontrá tu Kairos más cerca.", href: "/sucursales", icon: MapPin },
  { title: "Instalá Kairos Club", subtitle: "Accedé desde la pantalla de inicio.", href: "/instalar", icon: Smartphone }
];

export default function Home() {
  return <>
    <section className="container landing" aria-labelledby="landing-title">
      <div className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span /> El club de Kairos Barbería</p>
          <h1 id="landing-title">Tu estilo.<br /><em>Tu club.</em></h1>
          <p>Sumate a Kairos Club y participá del sorteo de diciembre. Tres premios, una participación por socio registrado.</p>
          <div className="hero-actions">
            <Link href="/registro" className="button primary">Registrarme para participar <ArrowUpRight size={18} aria-hidden /></Link>
            <Link href="/sorteo" className="button outline">Ver premios</Link>
            <Link href="/servicios" className="button outline">Explorar servicios</Link>
          </div>
        </div>
        <div className="hero-photo"><Image src="/barberia.webp" alt="" fill preload sizes="(max-width: 750px) 100vw, 58vw" /></div>
      </div>
    </section>
    <section className="container home-actions" aria-label="Explorá Kairos">
      {actions.map(({ title, subtitle, href, icon: Icon }) => <Link className="action-card" href={href} key={href}>
        <Icon className="accent" size={23} aria-hidden />
        <div><h2>{title}</h2><p>{subtitle}</p></div><ArrowUpRight size={18} className="card-arrow" aria-hidden />
      </Link>)}
    </section>
  </>;
}
