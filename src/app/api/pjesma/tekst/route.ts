import { hasLyricsPdf } from "@/config/packages";
import { dbEnabled, getOrder } from "@/lib/db";
import { lyricsPdf } from "@/lib/lyrics-pdf";
import { forWhomRow } from "@/lib/names";
import { verifyPay } from "@/lib/sign";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * The lyrics PDF (add-on or Obiteljski paket), linked from the song e-mail. Built on every download from the
 * stored lyrics, so nothing is stored and no AI call is made. Only for paid orders that include it.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  if (!dbEnabled() || !verifyPay(id, sp.get("t") ?? "")) return new Response("Neispravan link.", { status: 403 });
  const row = await getOrder(id);
  if (!row) return new Response("Narudžba ne postoji.", { status: 404 });
  if (row.status === "ceka_uplatu" || !hasLyricsPdf(row) || !row.gen?.preview_lyrics) {
    return new Response("Tekst pjesme nije dio ove narudžbe.", { status: 404 });
  }
  const pdf = await lyricsPdf(row);
  const name = `Pjesma ${forWhomRow(row)}`.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Pjesma";
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      // Opens in the browser (print from there); the file name is used when saving.
      "Content-Disposition": `inline; filename="pjesma.pdf"; filename*=UTF-8''${encodeURIComponent(name)}.pdf`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
