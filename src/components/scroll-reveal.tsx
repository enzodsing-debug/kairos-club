"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  glitch?: boolean;
};

export function ScrollReveal({ children, className = "", delay = 0, glitch = false }: ScrollRevealProps) {
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;

    node.classList.add("scroll-reveal--pending");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      node.classList.add("scroll-reveal--visible");
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      node.classList.add("scroll-reveal--visible");
      observer.unobserve(node);
      observer.disconnect();
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div
    ref={nodeRef}
    className={`scroll-reveal ${glitch ? "scroll-reveal--glitch" : ""} ${className}`.trim()}
    style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
  >
    {children}
  </div>;
}
