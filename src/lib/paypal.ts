import "server-only";
import { siteConfig } from "@/config/site";
import { dbId } from "./db";
import { priceLines, totalOf } from "./order";
import type { CheckoutInput } from "./stripe";

/**
 * PayPal Checkout (Orders API v2, plain REST): the buyer pays with a PayPal account or as a guest by card,
 * the amount is filled in. On when PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are set
 * (PayPal Developer → Apps & Credentials → your app). PAYPAL_ENV=sandbox for test credentials.
 */

export const paypalEnabled = () => !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
const api = () => (process.env.PAYPAL_ENV === "sandbox" ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com");

let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.exp > Date.now()) return cached.token;
  const basic = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${api()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in - 120) * 1000 };
  return j.access_token;
}

async function call<T>(path: string, method: "GET" | "POST", body?: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`${api()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

const eur = (n: number) => ({ currency_code: "EUR", value: n.toFixed(2) });

interface PaypalOrder {
  id?: string;
  status?: string;
  links?: { href: string; rel: string }[];
  details?: { issue?: string }[];
  purchase_units?: {
    reference_id?: string;
    custom_id?: string;
    payments?: { captures?: { status?: string; amount?: { currency_code?: string; value?: string } }[] };
  }[];
}

/** Creates a PayPal order for one of ours and returns the page to send the buyer to, or null on failure. */
export async function createPaypalOrder(o: CheckoutInput): Promise<string | null> {
  const id = dbId(o.orderId);
  const lines = priceLines(o);
  const total = totalOf(lines);
  const base = siteConfig.siteUrl;
  try {
    const { ok, status, data } = await call<PaypalOrder>("/v2/checkout/orders", "POST", {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: id,
          custom_id: id,
          description: `${o.test ? "TEST " : ""}Narudžba ${id}`,
          amount: { ...eur(total), breakdown: { item_total: eur(total) } },
          items: lines.map((l, i) => ({
            name: (o.test ? "TEST" : i === 0 ? `Pjesma za ${o.recipientName}` : l.label).slice(0, 127),
            quantity: "1",
            unit_amount: eur(l.price),
            category: "DIGITAL_GOODS",
          })),
        },
      ],
      // No payment_source: the order is paid on our /placanje page through the PayPal JS SDK, which shows
      // a "Debit or Credit Card" button (pay by card without a PayPal account) next to the PayPal button.
      // The redirect flow (payment_source.paypal) only offered PayPal login for this account.
      // Prefills PayPal's guest card form: billing country Croatia instead of the US default, and the e-mail
      // from our form. The buyer can still change both.
      payer: { email_address: o.customerEmail, address: { country_code: "HR" } },
      application_context: { brand_name: siteConfig.brandName.slice(0, 127), shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW" },
    });
    if (!ok || !data.id) throw new Error(`create ${status} ${JSON.stringify(data.details ?? data).slice(0, 300)}`);
    return `${base}/placanje?id=${encodeURIComponent(id)}&token=${encodeURIComponent(data.id)}`;
  } catch (e) {
    console.error(`[paypal] order for ${id} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}

/** Our order id, whether the money was taken, and how much (as PayPal reports it). */
export interface PaypalCapture {
  orderId: string;
  completed: boolean;
  amount: number;
  currency: string;
}

const summary = (o: PaypalOrder): PaypalCapture => {
  const pu = o.purchase_units?.[0];
  const cap = pu?.payments?.captures?.[0];
  return {
    orderId: pu?.custom_id ?? pu?.reference_id ?? "",
    completed: cap?.status === "COMPLETED",
    amount: Number(cap?.amount?.value ?? 0),
    currency: cap?.amount?.currency_code ?? "",
  };
};

/** Reads a PayPal order for the pay page: amount, whether it can still be paid, and our order id. */
export async function getPaypalOrder(paypalId: string): Promise<{ orderId: string; amount: string; payable: boolean } | null> {
  if (!/^[A-Z0-9]{5,40}$/.test(paypalId)) return null;
  try {
    const got = await call<PaypalOrder & { purchase_units?: { amount?: { value?: string } }[] }>(`/v2/checkout/orders/${paypalId}`, "GET");
    if (!got.ok) return null;
    const pu = got.data.purchase_units?.[0];
    return {
      orderId: pu?.custom_id ?? pu?.reference_id ?? "",
      amount: pu?.amount?.value ?? "",
      payable: got.data.status === "CREATED" || got.data.status === "PAYER_ACTION_REQUIRED" || got.data.status === "APPROVED",
    };
  } catch {
    return null;
  }
}

/**
 * Takes the money for an approved PayPal order (PayPal's id, the `token` on the return URL).
 * Returns our order id and whether the capture completed; null if PayPal refused or is unreachable.
 */
export async function capturePaypalOrder(paypalId: string): Promise<PaypalCapture | null> {
  if (!/^[A-Z0-9]{5,40}$/.test(paypalId)) return null;
  try {
    const cap = await call<PaypalOrder>(`/v2/checkout/orders/${paypalId}/capture`, "POST", {});
    if (cap.ok) return summary(cap.data);
    // Already captured (return page reloaded, or the webhook got there first): read the order instead.
    if (cap.data.details?.some((d) => d.issue === "ORDER_ALREADY_CAPTURED")) {
      const got = await call<PaypalOrder>(`/v2/checkout/orders/${paypalId}`, "GET");
      if (got.ok) return summary(got.data);
    }
    console.error(`[paypal] capture ${paypalId} failed: ${cap.status} ${JSON.stringify(cap.data.details ?? "").slice(0, 300)}`);
    return null;
  } catch (e) {
    console.error(`[paypal] capture ${paypalId} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}

/** Checks a webhook really came from PayPal (needs PAYPAL_WEBHOOK_ID from the app's webhook settings). */
export async function verifyPaypalWebhook(headers: Headers, event: unknown): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) return false;
  try {
    const { ok, data } = await call<{ verification_status?: string }>("/v1/notifications/verify-webhook-signature", "POST", {
      auth_algo: headers.get("paypal-auth-algo"),
      cert_url: headers.get("paypal-cert-url"),
      transmission_id: headers.get("paypal-transmission-id"),
      transmission_sig: headers.get("paypal-transmission-sig"),
      transmission_time: headers.get("paypal-transmission-time"),
      webhook_id: webhookId,
      webhook_event: event,
    });
    return ok && data.verification_status === "SUCCESS";
  } catch {
    return false;
  }
}
