import "server-only";
import { createHash } from "node:crypto";
import { LYRICS_PDF, previewOffers, type Package } from "@/config/packages";
import type { OrderRow } from "./db";

/**
 * Secret test orders, to try the whole flow with a real payment: typing the test code in the name field, alone or before
 * a name ("code Ljerka"), makes every package cost TEST_PRICE (Stripe's minimum). The song is made for the name after
 * the code; the code itself is kept as the buyer's name, which is how the saved order is recognised. Such orders are
 * labelled TEST and left out of Meta and the sales statistics. Only the code's SHA-256 is stored here.
 * Change the code: node -e "console.log(require('crypto').createHash('sha256').update('newcode').digest('hex'))"
 */
const TEST_CODE_SHA256 = "6b0de80ec1839858e7b858f313d4283c00b35c38005d5d5d49001a7bebfaba98";
export const TEST_PRICE = 0.5;

const isCode = (s?: string | null) => !!s && createHash("sha256").update(s.trim().toLowerCase()).digest("hex") === TEST_CODE_SHA256;

/** The code and the name to sing, when the name field starts with the test code; otherwise null. */
export function readTestName(field: string): { code: string; name: string } | null {
  const [first, ...rest] = field.trim().split(/\s+/);
  return isCode(first) ? { code: first, name: rest.join(" ") || "Ana" } : null;
}

export const isTestOrder = (r: Pick<OrderRow, "customer_name">) => isCode(r.customer_name);

/** Packages on /pregled and /plati at this order's prices. */
export const offersFor = (r: OrderRow): Package[] =>
  isTestOrder(r) ? previewOffers(r).map((p) => ({ ...p, price: TEST_PRICE, was: undefined })) : previewOffers(r);

/** The lyrics PDF at this order's price (free in a test, so the total stays TEST_PRICE). */
export const pdfFor = (r: OrderRow) => (isTestOrder(r) ? { ...LYRICS_PDF, price: 0 } : LYRICS_PDF);
