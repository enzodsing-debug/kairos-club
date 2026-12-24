"use client";

import { useRef, useState, type ReactNode } from "react";

export function MobileMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => { if (menu.current) menu.current.open = false; };

  return <details className="mobile-menu" ref={menu} onToggle={(event) => setOpen(event.currentTarget.open)} onKeyDown={(event) => {
    if (event.key === "Escape") {
      close();
      menu.current?.querySelector("summary")?.focus();
    }
  }}>
    <summary className="mobile-menu-toggle" aria-label={open ? "Cerrar menú" : "Abrir menú"} title={open ? "Cerrar menú" : "Abrir menú"}>
      <span aria-hidden /><span aria-hidden /><span aria-hidden />
    </summary>
    <button type="button" className="mobile-menu-backdrop" onClick={close} aria-label="Cerrar menú lateral" tabIndex={-1} />
    <nav className="mobile-menu-panel" aria-label="Menú móvil" onClick={(event) => {
      if (event.target instanceof Element && event.target.closest("a")) close();
    }}>
      <p className="mobile-menu-heading">Menú</p>
      {children}
    </nav>
  </details>;
}
