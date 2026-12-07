import { dbEnabled, getOrder } from "@/lib/db";

/**
 * Whether an order still waits for payment. Used by the "your order is waiting" bar for visitors who
 * left without paying. Answers only paid / unpaid, nothing about the order itself.
 */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^#?[A-Z]{1,4}-\d{3,6}$/.test(id) || !dbEnabled()) return Response.json({ status: "unknown" });
  const row = await getOrder(id);
  if (!row) return Response.json({ status: "unknown" });
  return Response.json(
    { status: row.status === "ceka_uplatu" ? "unpaid" : "paid" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
