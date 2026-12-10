import Link from "next/link";
import { PageHeading } from "@/components/shell";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BookingPayment({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const estado = first(params.estado);

  const title = estado === "exito"
    ? "Pago recibido"
    : estado === "fallido"
      ? "No se pudo completar el pago"
      : estado === "pendiente"
        ? "Pago pendiente"
        : "Procesando tu pago";

  const message = estado === "exito"
    ? "Estamos confirmando tu seña. Cuando Mercado Pago notifique la acreditación, el turno quedará confirmado y se sincronizará con Kairos Caja."
    : estado === "fallido"
      ? "La reserva no quedó confirmada. Podés volver a intentarlo desde Turnos."
      : "Mercado Pago está procesando la operación. El estado se actualizará automáticamente cuando recibamos la confirmación.";

  return <section className="container page">
    <PageHeading kicker="Reservas" title={title}><p>{message}</p></PageHeading>
    <article className="panel stack">
      <p>La seña corresponde al 50% del total de la reserva. El saldo restante se abona en la barbería.</p>
      <div className="cluster">
        <Link className="button" href="/club">Ir a mi club</Link>
        <Link className="button outline" href="/turnos">Volver a turnos</Link>
      </div>
    </article>
  </section>;
}
