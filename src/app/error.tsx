"use client";

export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return <section className="container page narrow"><h1>No pudimos cargar la página</h1>
    <p>Volvé a probar en unos segundos.</p><button type="button" className="button primary" onClick={reset}>Reintentar</button>
  </section>;
}
