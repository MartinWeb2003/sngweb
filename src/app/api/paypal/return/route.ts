import { siteConfig } from "@/config/site";
import { dbId } from "@/lib/db";
import { fulfillPaid } from "@/lib/fulfill";
import { capturePaypalOrder, paypalEnabled } from "@/lib/paypal";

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
      await fulfillPaid(dbId(id), { amount: res.amount, currency: res.currency, via: "PayPal" });
    }
  }
  return Response.redirect(new URL(`/hvala?id=${encodeURIComponent(id)}`, siteConfig.siteUrl), 303);
}
