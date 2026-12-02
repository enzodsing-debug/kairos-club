"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

const prizes = [
  { title: "iPhone 15", label: "Primer premio", image: "/premio-iphone15-vertical.jpg" },
  { title: "Bici rodado 29", label: "Segundo premio", image: "/premio-bici-r29-vertical.jpg" },
  { title: "6 meses de cortes gratis", label: "Tercer premio", image: "/premio-cortes-vertical.jpg" }
] as const;

export function PrizeCarousel() {
  const [active, setActive] = useState(0);
  const prize = prizes[active];
  const move = (direction: number) => setActive((current) => (current + direction + prizes.length) % prizes.length);

  return <div className="prize-carousel" aria-roledescription="carrusel" aria-label="Premios del sorteo">
    <div className="prize-art">
      <span className="prize-number">{String(active + 1).padStart(2, "0")}</span>
      <Image key={prize.image} src={prize.image} alt={prize.title} fill sizes="(max-width: 750px) 100vw, 52vw" priority={active === 0} />
      <strong>{prize.title}</strong>
    </div>
    <div className="prize-meta">
      <div><p className="eyebrow">{prize.label}</p><p className="muted">Deslizá para conocer los premios</p></div>
      <div className="carousel-controls">
        <button type="button" className="carousel-arrow" onClick={() => move(-1)} aria-label="Premio anterior"><ChevronLeft size={20} /></button>
        <span aria-live="polite">{active + 1} / {prizes.length}</span>
        <button type="button" className="carousel-arrow" onClick={() => move(1)} aria-label="Premio siguiente"><ChevronRight size={20} /></button>
      </div>
    </div>
  </div>;
}
