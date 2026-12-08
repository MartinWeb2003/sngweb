import { revolutPayUrl, siteConfig } from "@/config/site";
import { dbEnabled, getOrder } from "@/lib/db";
import { verifyPay } from "@/lib/sign";
import { createCheckout, stripeCheckout } from "@/lib/stripe";

/**
 * Lasting pay link from e-mails and the "čeka uplatu" bar. Stripe sessions expire after a day, so this
 * opens a fresh one on every visit. Paid orders go to the thank-you page instead.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  const home = new URL("/#narudzba", siteConfig.siteUrl);
  if (!dbEnabled() || !verifyPay(id, sp.get("t") ?? "")) return Response.redirect(home, 303);

  const row = await getOrder(id);
  if (!row) return Response.redirect(home, 303);
  if (row.status !== "ceka_uplatu") return Response.redirect(new URL(`/hvala?id=${encodeURIComponent(row.id)}`, siteConfig.siteUrl), 303);

  const url = stripeCheckout()
    ? await createCheckout({
        orderId: row.id,
        recipientName: row.recipient_name,
        customerEmail: row.customer_email,
        video: row.video,
        express: row.express,
      })
    : null;
  return Response.redirect(url ?? revolutPayUrl(row.id), 303);
}
