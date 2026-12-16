"use client";

import { useRouter } from "next/navigation";

export function BookingRealtimeRefresh() {
  const router = useRouter();
  return (
    <div className="booking-manual-refresh" aria-live="polite">
      <span className="muted">Los horarios se mantienen estables mientras elegís.</span>
      <button className="button outline" type="button" onClick={() => router.refresh()}>
        Actualizar horarios
      </button>
    </div>
  );
}
