import { siteConfig } from "@/config/site";
import { dbId } from "@/lib/db";
import { fulfillPaid } from "@/lib/fulfill";
import { capturePaypalOrder, paypalEnabled } from "@/lib/paypal";
import { songPageUrl } from "@/lib/sign";

/**
 * PayPal sends the buyer here after approving (…?id=<our order>&token=<PayPal order>). Takes the money,
 * marks the order paid when the capture completed for the full amount, then shows the thank-you page (which reads the status).
 */
export const maxDuration = 300;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id") ?? "";
  const token = sp.get("token") ?? "";
  if (paypalEnabled() && id && token) {
    const res = await capturePaypalOrder(token);
    if (res?.completed && dbId(res.orderId) === dbId(id)) {
      try {
        await fulfillPaid(dbId(id), { amount: res.amount, currency: res.currency, via: "PayPal" });
      } catch (e) {
        // PayPal's webhook sends the payment again; the buyer still gets the thank-you page.
        console.error(`[paypal] order ${id} is paid but not saved yet:`, e instanceof Error ? e.message : e);
      }
      return Response.redirect(songPageUrl(id), 303);
    }
  }
  return Response.redirect(new URL(`/hvala?id=${encodeURIComponent(id)}`, siteConfig.siteUrl), 303);
}
