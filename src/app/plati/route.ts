import { revolutPayUrl, siteConfig } from "@/config/site";
import { dbEnabled, getOrder, patchOrder } from "@/lib/db";
import { previewPageUrl, verifyPay } from "@/lib/sign";
import { openCheckout } from "@/lib/checkout";
import { packageLabel, previewOffers } from "@/config/packages";

/**
 * Lasting pay link from e-mails and the "čeka uplatu" bar. Stripe sessions and PayPal orders expire, so this
 * opens a fresh checkout on every visit. Paid orders go to the thank-you page instead.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  const home = new URL("/#narudzba", siteConfig.siteUrl);
  if (!dbEnabled() || !verifyPay(id, sp.get("t") ?? "")) return Response.redirect(home, 303);

  let row = await getOrder(id);
  if (!row) return Response.redirect(home, 303);
  if (row.status !== "ceka_uplatu") return Response.redirect(new URL(`/hvala?id=${encodeURIComponent(row.id)}`, siteConfig.siteUrl), 303);

  // Package picked on /pregled (?p=): switch the unpaid order to it, with the server-side price.
  const pick = previewOffers(row).find((p) => p.id === sp.get("p"));
  if (pick && (pick.id !== row.package || Number(row.total_eur) !== pick.price)) {
    row = (await patchOrder(row.id, { package: pick.id, total_eur: pick.price, video: pick.video, express: pick.express }, "status=eq.ceka_uplatu")) ?? row;
  }

  const url = await openCheckout({
    orderId: row.id,
    recipientName: row.recipient_name,
    customerEmail: row.customer_email,
    // The price saved with the order, so a later visit never charges a different amount.
    lines: [{ label: packageLabel(row), price: Number(row.total_eur) }],
    // Back from checkout: preview orders return to their preview page, where the packages are.
    ...(row.flow === "preview" && (row.preview_url || row.gen) && { cancelUrl: previewPageUrl(row.id) }),
  });
  return Response.redirect(url ?? revolutPayUrl(row.id), 303);
}
