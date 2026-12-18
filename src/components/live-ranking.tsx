"use client";

import { useRouter } from "next/navigation";

export function LiveRanking() {
  const router = useRouter();

  return (
    <div className="ranking-live" aria-live="polite">
      <span aria-hidden="true" />
      <span>Actualización manual</span>
      <button className="button outline" type="button" onClick={() => router.refresh()}>
        Actualizar ranking
      </button>
    </div>
  );
}
