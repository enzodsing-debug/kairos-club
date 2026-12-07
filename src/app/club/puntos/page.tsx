import Link from "next/link";
import { PageHeading } from "@/components/shell";
import { PointsInformation } from "@/components/points-information";
import { getPointsConfiguration } from "@/lib/points";
import { requireCustomer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ClubPoints() {
  await requireCustomer();
  const config = await getPointsConfiguration();
  return <section className="container page">
    <Link href="/club" className="back-link">← Volver a Mi club</Link>
    <PageHeading kicker="Kairos Club" title="Tus puntos Kairos"><p>Sumás puntos cada vez que realizás un servicio o comprás un producto en Kairos. Los puntos se acreditan cuando la operación es confirmada en caja.</p></PageHeading>
    <PointsInformation rules={config.rules} />
  </section>;
}
