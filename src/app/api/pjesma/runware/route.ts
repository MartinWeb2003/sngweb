import { advanceFull, advancePreview } from "@/lib/autosong";
import { dbEnabled, getOrder } from "@/lib/db";
import { verifyPay } from "@/lib/sign";

export const maxDuration = 60;

/**
 * Runware calls this when a music task is done (webhookURL with the order's signed token). The body is not trusted:
 * advance*() asks Runware itself for the result.
 */
export async function POST(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  if (!dbEnabled() || !verifyPay(id, sp.get("t") ?? "")) return new Response("forbidden", { status: 403 });
  const row = await getOrder(id);
  if (!row) return new Response("ok");
  if (row.status === "ceka_uplatu") await advancePreview(row);
  else await advanceFull(row);
  return new Response("ok");
}
