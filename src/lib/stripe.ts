import "server-only";
import Stripe from "stripe";
import { siteConfig } from "@/config/site";
import { dbId } from "./db";
import { priceLines } from "./order";

/**
 * Stripe Checkout: card, Apple Pay and Google Pay with the exact amount filled in.
 * On when STRIPE_SECRET_KEY is set; without it the site falls back to the revolut.me link.
 * Payment methods shown are the ones switched on in the Stripe dashboard (Settings → Payment methods).
 */

export const stripeEnabled = () => !!process.env.STRIPE_SECRET_KEY;
export type PaymentProvider = "stripe" | "revolut";
export const paymentProvider = (): PaymentProvider =>
  stripeEnabled() && siteConfig.checkout === "stripe" ? "stripe" : "revolut";
/** Customers are sent to Stripe Checkout (key set and siteConfig.checkout is "stripe"). */
export const stripeCheckout = () => paymentProvider() === "stripe";

let client: Stripe | null = null;
export const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!));

export interface CheckoutInput {
  orderId: string;
  recipientName: string;
  customerEmail: string;
  video: boolean;
  express: boolean;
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
      line_items: priceLines(o).map((l, i) => ({
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: Math.round(l.price * 100),
          product_data: i === 0 ? { name: `Pjesma za ${o.recipientName}`.slice(0, 120), description: l.label } : { name: l.label },
        },
      })),
      success_url: `${base}/hvala?id=${encodeURIComponent(id)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/#narudzba`,
    });
    return session.url;
  } catch (e) {
    console.error(`[stripe] checkout for ${id} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}
