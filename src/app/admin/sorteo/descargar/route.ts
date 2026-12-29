import { requireAdmin } from "@/lib/session";
import { currentBuenosAiresMonth, getSorteoRows } from "@/lib/sorteo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await requireAdmin();
  const requested = new URL(request.url).searchParams.get("mes");
  const mes = requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : currentBuenosAiresMonth();
  const rows = await getSorteoRows(mes);
  const names = rows.flatMap((row) => Array.from({ length: row.services }, () => row.name));
  const safe = (value: string) => '"' + (/^[\s]*[=+\-@]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"';
  const body = "\uFEFFNombre\r\n" + names.map(safe).join("\r\n") + "\r\n";
  return new Response(body, { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="kairos-sorteo-${mes}.csv"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff"
  } });
}
