"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const prizes = [
  { number: "1", title: "iPhone 15", image: "/premio-iphone15-vertical.jpg" },
  { number: "2", title: "Bici rodado 29", image: "/premio-bici-r29-vertical.jpg" },
  { number: "3", title: "6 meses de cortes gratis", image: "/premio-cortes-detalle.jpg" }
] as const;

export function DrawBanner({ synced }: { synced: boolean }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % prizes.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  return <Link className="draw-banner" href="/sorteo" aria-label="Ver los premios del sorteo de diciembre de 2026">
    <div className="draw-banner-copy">
      <p className="eyebrow">Sorteo de diciembre 2026</p>
      <h2>Ya estás participando por el sorteo de diciembre de 2026.</h2>
      <p>{synced ? "Tu registro está confirmado en Kairos Caja." : "Tu registro se está confirmando en Kairos Caja."} <span>Ver premios</span></p>
    </div>
    <div className="draw-banner-prizes" aria-hidden="true">
      {prizes.map((prize, index) => <div className={`draw-banner-prize ${index === active ? "active" : ""}`} key={prize.number}>
        <Image src={prize.image} alt="" fill sizes="(max-width: 750px) 28vw, 13vw" />
        <span>{prize.number}</span>
      </div>)}
    </div>
  </Link>;
}
