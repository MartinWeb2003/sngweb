import { fulfillPaid, reportPayment, type VerifiedPayment } from "@/lib/fulfill";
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
  let orderId = "";
  let paid: VerifiedPayment | null = null;
  if (event.event_type === "CHECKOUT.ORDER.APPROVED" && r.id) {
    const res = await capturePaypalOrder(r.id);
    if (res?.completed && res.orderId) {
      orderId = res.orderId;
      paid = { amount: res.amount, currency: res.currency, via: "PayPal" };
    }
  } else if (event.event_type === "PAYMENT.CAPTURE.COMPLETED" && r.custom_id && r.status === "COMPLETED") {
    orderId = r.custom_id;
    paid = { amount: Number(r.amount?.value ?? 0), currency: r.amount?.currency_code ?? "", via: "PayPal" };
  }
  if (paid) {
    try {
      const result = await fulfillPaid(orderId, paid);
      if (result === "missing" || result === "mismatch") await reportPayment(result, orderId, paid);
    } catch (e) {
      console.error(`[paypal] order ${orderId} is paid but not saved, PayPal will retry:`, e instanceof Error ? e.message : e);
      return new Response("Narudžba nije spremljena.", { status: 500 });
    }
  }
  return new Response("ok");
}
