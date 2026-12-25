import { dbEnabled, editGen, getOrder } from "@/lib/db";
import { GIFT_LIMITS } from "@/lib/gift";
import { verifyPay } from "@/lib/sign";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max) || undefined : undefined);

/** Saves what the buyer writes on the gift page ("od koga" and a message). Needs the order's own link. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof b?.id === "string" ? b.id : "";
  if (!b || !dbEnabled() || !verifyPay(id, typeof b.t === "string" ? b.t : "")) return Response.json({ ok: false }, { status: 403 });
  const row = await getOrder(id);
  if (!row?.gen || row.status === "ceka_uplatu") return Response.json({ ok: false }, { status: 409 });
  const gift = { from: clean(b.from, GIFT_LIMITS.from), message: clean(b.message, GIFT_LIMITS.message) };
  const saved = await editGen(row.id, (r) => (r.gen ? { gen: { ...r.gen, gift } } : null));
  return Response.json({ ok: !!saved }, { status: saved ? 200 : 503 });
}
