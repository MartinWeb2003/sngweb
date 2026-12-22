import { revolutPayUrl, siteConfig } from "@/config/site";
import { dbEnabled, getOrder, patchOrder } from "@/lib/db";
import { previewPageUrl, verifyPay } from "@/lib/sign";
import { openCheckout } from "@/lib/checkout";
import { after } from "next/server";
import { recordEvent, requestFacts } from "@/lib/analytics-server";
import { inAppOf } from "@/lib/inapp";
import { LYRICS_PDF, packageLabel, packageOfRow, previewOffers } from "@/config/packages";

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
  // &pdf=1 adds the lyrics PDF (only when the lyrics exist and the package doesn't already include it).
  const pick = previewOffers(row).find((p) => p.id === sp.get("p"));
  if (pick) {
    const pdf = sp.get("pdf") === "1" && !!row.gen?.preview_lyrics && !LYRICS_PDF.includedIn.includes(pick.id);
    const total = pick.price + (pdf ? LYRICS_PDF.price : 0);
    if (pick.id !== row.package || Number(row.total_eur) !== total || !!row.gen?.pdf !== pdf) {
      const patch = { package: pick.id, total_eur: total, video: pick.video, express: pick.express, ...(row.gen && { gen: { ...row.gen, pdf } }) };
      row = (await patchOrder(row.id, patch, "status=eq.ceka_uplatu")) ?? row;
    }
  }
  const pdfLine = row.gen?.pdf && !LYRICS_PDF.includedIn.includes(packageOfRow(row)?.id ?? "mini") ? LYRICS_PDF.price : 0;

  const url = await openCheckout({
    orderId: row.id,
    recipientName: row.recipient_name,
    customerEmail: row.customer_email,
    // The price saved with the order, so a later visit never charges a different amount.
    lines: [
      { label: packageLabel(row), price: Number(row.total_eur) - pdfLine },
      ...(pdfLine ? [{ label: LYRICS_PDF.name, price: pdfLine }] : []),
    ],
    // Back from checkout: preview orders return to their preview page, where the packages are.
    // "nazad=1" lets the page count a return from checkout without paying.
    ...(row.flow === "preview" && (row.preview_url || row.gen) && { cancelUrl: `${previewPageUrl(row.id)}&nazad=1` }),
  });
  const facts = requestFacts(req);
  const app = inAppOf(req.headers.get("user-agent") ?? "") ?? "preglednik";
  const props = { paket: row.package ?? "", iznos: Number(row.total_eur), tok: row.flow ?? "", app, ok: !!url };
  after(() => recordEvent({ name: "checkout_open", path: "/plati", props, ...facts }));
  return Response.redirect(url ?? revolutPayUrl(row.id), 303);
}
