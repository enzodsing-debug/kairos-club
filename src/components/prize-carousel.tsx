"use client";

import { ChevronLeft, ChevronRight, Gift, Smartphone, Bike } from "lucide-react";
import { useState } from "react";

const prizes = [
  { title: "iPhone 15", label: "Primer premio", icon: Smartphone, tone: "lime" },
  { title: "Bici rodado 29", label: "Segundo premio", icon: Bike, tone: "cream" },
  { title: "6 meses de cortes gratis", label: "Tercer premio", icon: Gift, tone: "dark" }
] as const;

export function PrizeCarousel() {
  const [active, setActive] = useState(0);
  const prize = prizes[active];
  const Icon = prize.icon;
  const move = (direction: number) => setActive((current) => (current + direction + prizes.length) % prizes.length);

  return <div className="prize-carousel" aria-roledescription="carrusel" aria-label="Premios del sorteo">
    <div className={`prize-art ${prize.tone}`}>
      <span className="prize-number">{String(active + 1).padStart(2, "0")}</span>
      <Icon size={116} strokeWidth={1.15} aria-hidden />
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
