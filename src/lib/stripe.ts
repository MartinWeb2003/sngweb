import "server-only";
import Stripe from "stripe";
import { siteConfig } from "@/config/site";
import { dbId } from "./db";
import type { OrderLine } from "@/types/order";

/**
 * Stripe Checkout: card, Apple Pay and Google Pay with the exact amount filled in.
 * On when STRIPE_SECRET_KEY is set; without it the site falls back to the revolut.me link.
 * Payment methods shown are the ones switched on in the Stripe dashboard (Settings → Payment methods).
 */

export const stripeEnabled = () => !!process.env.STRIPE_SECRET_KEY;

let client: Stripe | null = null;
export const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!));

export interface CheckoutInput {
  orderId: string;
  /** What is bought, e.g. "Pjesma za Ljerku". */
  song: string;
  customerEmail: string;
  /** What to charge, one checkout line each (from priceLines, or the saved total for the pay-later link). */
  lines: OrderLine[];
  /** Where "back" on the checkout page leads (the buyer's preview page for preview orders). Default: the order form. */
  cancelUrl?: string;
}

/** Creates a Checkout Session for an order and returns its URL (valid for 24 h), or null on failure. */
export async function createCheckout(o: CheckoutInput): Promise<string | null> {
  const id = dbId(o.orderId);
  const base = siteConfig.siteUrl;
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      locale: "hr",
      customer_email: o.customerEmail,
      client_reference_id: id,
      metadata: { order_id: id },
      payment_intent_data: { description: `Narudžba ${id}`, metadata: { order_id: id } },
      // Same server-side prices as the order itself, one line per item.
      line_items: o.lines.filter((l) => l.price > 0).map((l, i) => ({
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: Math.round(l.price * 100),
          product_data: i === 0 ? { name: o.song.slice(0, 120), description: l.label } : { name: l.label },
        },
      })),
      success_url: `${base}/hvala?id=${encodeURIComponent(id)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: o.cancelUrl ?? `${base}/#narudzba`,
    });
    return session.url;
  } catch (e) {
    console.error(`[stripe] checkout for ${id} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}
