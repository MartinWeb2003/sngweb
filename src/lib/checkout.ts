import "server-only";
import { siteConfig } from "@/config/site";
import { paypalEnabled, createPaypalOrder } from "./paypal";
import { createCheckout, stripeEnabled, type CheckoutInput } from "./stripe";

/**
 * Which checkout customers get, from siteConfig.checkout. Falls back to the revolut.me link when the
 * chosen provider has no keys. Webhooks of every provider stay on for checkouts already opened.
 */
export type PaymentProvider = "stripe" | "paypal" | "revolut";

export const paymentProvider = (): PaymentProvider => {
  const want = siteConfig.checkout;
  if (want === "stripe" && stripeEnabled()) return "stripe";
  if (want === "paypal" && paypalEnabled()) return "paypal";
  return "revolut";
};

/** Buyers pay on a hosted checkout with the amount filled in (Stripe or PayPal), not on revolut.me. */
export const onlineCheckout = () => paymentProvider() !== "revolut";

/** Short "how you can pay" line for e-mails. */
export const checkoutMethods = () =>
  paymentProvider() === "paypal"
    ? "PayPal ili kartica (bez PayPal računa), sigurno preko PayPala"
    : "Kartica, Apple Pay ili Google Pay, sigurno preko Stripea";

/** Opens a checkout for the order with the current provider; null for Revolut or on failure. */
export async function openCheckout(o: CheckoutInput): Promise<string | null> {
  const p = paymentProvider();
  if (p === "stripe") return createCheckout(o);
  if (p === "paypal") return createPaypalOrder(o);
  return null;
}
