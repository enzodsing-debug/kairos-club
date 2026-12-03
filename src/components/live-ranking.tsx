"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function LiveRanking({ intervalMs = 30000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const interval = window.setInterval(() => router.refresh(), intervalMs);
    return () => window.clearInterval(interval);
  }, [intervalMs, router]);

  return <p className="ranking-live" aria-live="polite"><span aria-hidden="true" /> Actualización en vivo · cada 30 segundos</p>;
}
