import { notFound } from "next/navigation";
import { legalEdition } from "@/lib/legal";
import { PageHeading } from "@/components/shell";

export const dynamic = "force-dynamic";

export default function DevelopmentLegal() {
  if (legalEdition()?.version !== "desarrollo-v1") notFound();
  return <section className="container page narrow">
    <PageHeading kicker="Versión de desarrollo" title="Términos y privacidad de prueba" />
    <div className="panel stack">
      <p>Usá datos ficticios en este entorno. El registro guarda tus datos de perfil, tu aceptación de esta versión, la preferencia de promociones y una contraseña protegida con hash.</p>
      <p>La app usa una cookie de sesión para mantener tu cuenta abierta. Podés cambiar la preferencia de comunicaciones desde tu perfil.</p>
      <p>El registro público requiere términos y aviso de privacidad aprobados por Kairos Barbería.</p>
    </div>
  </section>;
}
