import { advanceFull, advancePreview } from "@/lib/autosong";
import { dbEnabled, getOrder } from "@/lib/db";
import { verifyPay } from "@/lib/sign";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Polled by /pregled (preview) and /hvala (full song after payment). Each call also moves the song forward,
 * so it works even when Runware's webhook never arrives.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  if (!dbEnabled() || !verifyPay(id, sp.get("t") ?? "")) return Response.json({ error: "Neispravan link." }, { status: 403 });
  const row = await getOrder(id);
  if (!row) return Response.json({ error: "Narudžba ne postoji." }, { status: 404 });
  if (row.status === "ceka_uplatu") return Response.json({ paid: false, preview: await advancePreview(row) });
  return Response.json({ paid: true, song: await advanceFull(row) });
}
