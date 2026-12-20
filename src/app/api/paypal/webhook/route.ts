import { fulfillPaid } from "@/lib/fulfill";
import { capturePaypalOrder, paypalEnabled, verifyPaypalWebhook } from "@/lib/paypal";

/**
 * PayPal → backup for buyers who close the tab before returning to the site. Register in PayPal Developer →
 * your app → Webhooks: https://<domain>/api/paypal/webhook with CHECKOUT.ORDER.APPROVED and
 * PAYMENT.CAPTURE.COMPLETED, then put the webhook's ID in PAYPAL_WEBHOOK_ID.
 */
interface Event {
  event_type?: string;
  resource?: { id?: string; custom_id?: string; status?: string; amount?: { currency_code?: string; value?: string } };
}

export const maxDuration = 300;

export async function POST(req: Request) {
  if (!paypalEnabled() || !process.env.PAYPAL_WEBHOOK_ID) return new Response("PayPal nije postavljen.", { status: 503 });
  let event: Event;
  try {
    event = (await req.json()) as Event;
  } catch {
    return new Response("Neispravan zahtjev.", { status: 400 });
  }
  if (!(await verifyPaypalWebhook(req.headers, event))) return new Response("Neispravan potpis.", { status: 400 });

  const r = event.resource ?? {};
  if (event.event_type === "CHECKOUT.ORDER.APPROVED" && r.id) {
    const res = await capturePaypalOrder(r.id);
    if (res?.completed && res.orderId) await fulfillPaid(res.orderId, { amount: res.amount, currency: res.currency, via: "PayPal" });
  } else if (event.event_type === "PAYMENT.CAPTURE.COMPLETED" && r.custom_id && r.status === "COMPLETED") {
    await fulfillPaid(r.custom_id, { amount: Number(r.amount?.value ?? 0), currency: r.amount?.currency_code ?? "", via: "PayPal" });
  }
  return new Response("ok");
}
