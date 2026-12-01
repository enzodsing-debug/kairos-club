import Link from "next/link";
import { PageHeading } from "@/components/shell";

export default function NotFound() {
  return <section className="container page narrow">
    <PageHeading kicker="Kairos Club" title="Página no encontrada" />
    <Link href="/" className="button primary">Volver al inicio</Link>
  </section>;
}
