import { PageHeading } from "@/components/shell";

export default function Install() {
  return <section className="container page">
    <PageHeading kicker="Kairos Club" title="Instalá la app"><p>Agregá Kairos Club a la pantalla de inicio de tu teléfono.</p></PageHeading>
    <div className="grid-two">
      <article className="panel stack"><h2>Android</h2><ol><li>Abrí Kairos Club en Chrome.</li><li>Abrí el menú de tres puntos.</li>
        <li>Elegí «Instalar aplicación» o «Agregar a la pantalla principal» y confirmá.</li></ol></article>
      <article className="panel stack"><h2>iPhone</h2><ol><li>Abrí Kairos Club en Safari.</li><li>Tocá Compartir.</li>
        <li>Elegí «Agregar a inicio» y tocá Agregar.</li></ol></article>
    </div>
    <p className="muted">Las opciones varían según el navegador y la versión del sistema. También podés usar Kairos Club desde el navegador.</p>
  </section>;
}
