import type Stripe from "stripe";
import { fulfillPaid } from "@/lib/fulfill";
import { stripe, stripeEnabled } from "@/lib/stripe";

/**
 * Stripe → "payment completed". Register in Stripe: Developers → Webhooks → endpoint
 * https://<domain>/api/stripe/webhook with the events checkout.session.completed and
 * checkout.session.async_payment_succeeded, then put its signing secret in STRIPE_WEBHOOK_SECRET.
 */
// The paid song is generated and e-mailed in after() (lib/fulfill), which needs a few minutes.
export const maxDuration = 300;

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeEnabled() || !secret) return new Response("Stripe nije postavljen.", { status: 503 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Neispravan potpis.", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object as Stripe.Checkout.Session;
    const id = s.metadata?.order_id ?? s.client_reference_id;
    if (id && s.payment_status === "paid") {
      const r = await fulfillPaid(id, { amount: (s.amount_total ?? 0) / 100, currency: s.currency ?? "", via: "Stripe" });
      if (r === "missing") console.error(`[stripe] paid session ${s.id} for unknown order ${id}`);
    }
  }
  return Response.json({ received: true });
}
