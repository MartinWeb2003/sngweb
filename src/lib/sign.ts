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

/** The buyer's own page after paying: the song, download and the gift page settings. */
export function songPageUrl(orderId: string) {
  const id = dbId(orderId);
  return `${siteConfig.siteUrl}/hvala?id=${encodeURIComponent(id)}&t=${signPay(id)}`;
}

const GIFT_SIG = 16;
const signGift = (id: string) => createHmac("sha256", secret()!).update(`gift:${id}`).digest("base64url").slice(0, GIFT_SIG);

/** The page the buyer sends to the recipient. Its own signature, so it never opens the order or the payment. */
export function giftUrl(orderId: string) {
  const id = dbId(orderId);
  return `${siteConfig.siteUrl}/poklon/${encodeURIComponent(`${id}-${signGift(id)}`)}`;
}

/** Order id from a gift page code, or null when the signature is wrong. */
export function giftOrderId(code: string): string | null {
  const id = code.slice(0, -(GIFT_SIG + 1));
  if (!secret() || !id) return null;
  const a = Buffer.from(signGift(id));
  const b = Buffer.from(code.slice(-GIFT_SIG));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

/** Lasting pay link for e-mails and the "čeka uplatu" bar: opens a fresh Stripe Checkout every time. */
/** The lyrics PDF of a paid order (/api/pjesma/tekst), signed with the pay token. */
export function lyricsPdfUrl(orderId: string) {
  const id = dbId(orderId);
  return `${siteConfig.siteUrl}/api/pjesma/tekst?id=${encodeURIComponent(id)}&t=${signPay(id)}`;
}

export function payLinkUrl(orderId: string) {
  const id = dbId(orderId);
  return `${siteConfig.siteUrl}/plati?id=${encodeURIComponent(id)}&t=${signPay(id)}`;
}

/**
 * The customer's preview page (/pregled): player, guarantee and pay button. Uses the pay token, since it only
 * shows the customer's own order and leads to the same payment. `u` carries the preview link for orders saved
 * before 008_preview.sql ran (the page prefers the link stored with the order).
 */
export function previewPageUrl(orderId: string, previewUrl?: string) {
  const id = dbId(orderId);
  const u = previewUrl ? `&u=${encodeURIComponent(previewUrl)}` : "";
  return `${siteConfig.siteUrl}/pregled?id=${encodeURIComponent(id)}&t=${signPay(id)}${u}`;
}
