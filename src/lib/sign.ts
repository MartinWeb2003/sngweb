import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteConfig } from "@/config/site";
import { dbId } from "./db";

/**
 * Signed "confirm payment" links. Only the owner's order e-mail contains them, and the signature
 * (HMAC of the order ID with ORDER_CONFIRM_SECRET) means nobody can guess a link for another order.
 */

const secret = () => process.env.ORDER_CONFIRM_SECRET;

export const confirmEnabled = () => !!secret();

export function signOrder(orderId: string) {
  return createHmac("sha256", secret()!).update(dbId(orderId)).digest("base64url");
}

export function verifyOrder(orderId: string, token: string) {
  if (!secret() || !orderId || !token) return false;
  const a = Buffer.from(signOrder(orderId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function confirmUrl(orderId: string) {
  const id = dbId(orderId);
  return `${siteConfig.siteUrl}/potvrda?id=${encodeURIComponent(id)}&t=${signOrder(id)}`;
}

/**
 * Customer "pay" links (/plati?id=&t=). Signed with a different purpose than the owner's confirm link,
 * so a customer can never use their pay link to mark their own order paid.
 */
export function signPay(orderId: string) {
  return createHmac("sha256", secret()!).update(`pay:${dbId(orderId)}`).digest("base64url");
}

export function verifyPay(orderId: string, token: string) {
  if (!secret() || !orderId || !token) return false;
  const a = Buffer.from(signPay(orderId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Lasting pay link for e-mails and the "čeka uplatu" bar: opens a fresh Stripe Checkout every time. */
export function payLinkUrl(orderId: string) {
  const id = dbId(orderId);
  return `${siteConfig.siteUrl}/plati?id=${encodeURIComponent(id)}&t=${signPay(id)}`;
}
