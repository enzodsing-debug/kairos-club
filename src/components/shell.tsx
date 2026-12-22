import Link from "next/link";
import Image from "next/image";
import { CalendarDays, House, MapPin, Package, Scissors, Trophy, UserRound, UsersRound } from "lucide-react";
import { currentUser } from "@/lib/session";
import { getPointsSnapshot } from "@/lib/points";

export function Wordmark() {
  return <Link href="/" className="wordmark" aria-label="Kairos Club, inicio">
    <Image src="/kairos-club.png" alt="Kairos Club" width={112} height={112} priority />
  </Link>;
}

export async function Shell({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const points = user ? await getPointsSnapshot(user.id) : null;
  const accountTitle = user?.profile?.firstName?.trim() || "Mi cuenta";
  const links = [
    { href: "/", title: "Inicio", icon: House },
    { href: "/servicios", title: "Servicios", icon: Scissors },
    { href: "/productos", title: "Productos", icon: Package },
    { href: "/turnos", title: "Turnos", icon: CalendarDays },
    { href: "/sucursales", title: "Sucursales", icon: MapPin },
    { href: "/barberos", title: "Barberos", icon: UsersRound },
    { href: "/ranking", title: "Ranking", icon: Trophy },
    { href: "/club", title: accountTitle, icon: UserRound }
  ];
  return <>
    <a href="#contenido" className="skip">Saltar al contenido</a>
    <header className="header"><div className="container header-inner">
      <Wordmark />
      <nav className="desktop-nav" aria-label="Navegación principal">
        {links.slice(1, -1).map(({ href, title, icon: Icon }) => <Link href={href} key={href}><Icon size={24} aria-hidden /><span>{title}</span></Link>)}
      </nav>
      <Link className="button outline account-link" href="/club"><UserRound size={16} aria-hidden /><span className="account-link-copy"><span>{accountTitle}</span>{user && <small>{points?.balance ?? 0} pts</small>}</span></Link>
    </div></header>
    <main id="contenido">{children}</main>
    <footer className="footer"><div className="container footer-inner">
      <div className="footer-brand"><p>Kairos Barbería · Buenos Aires</p>{user?.role === "ADMIN" && <Link className="footer-admin-link" href="/admin">Cuenta administrativa</Link>}</div>
      <Link href="/instalar">Instalá la app</Link>
    </div></footer>
    <details className="mobile-menu">
      <summary className="mobile-menu-toggle" aria-label="Abrir menú" title="Abrir menú">
        <span aria-hidden /><span aria-hidden /><span aria-hidden />
      </summary>
      <nav className="mobile-menu-panel" aria-label="Menú móvil">
        <p className="mobile-menu-heading">Menú</p>
        {links.map(({ href, title, icon: Icon }) => <Link href={href} key={href}><Icon size={20} aria-hidden /><span>{href === "/club" ? "Mi cuenta" : title}</span></Link>)}
      </nav>
    </details>
  </>;
}

export function PageHeading({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  return <header className="page-heading"><p className="eyebrow">{kicker}</p><h1>{title}</h1>{children}</header>;
}
