import "server-only";
import type { OrderPayload } from "@/types/order";
import { cleanStory } from "@/config/packages";
import { DELIVERED_VISIBLE_DAYS, type OrderStatus } from "./status";

/**
 * Minimal Supabase (PostgREST) client for the `orders` table, see supabase/orders.sql.
 * Uses the secret / service-role key, so it must only run on the server.
 */

export type { OrderStatus };

export interface OrderRow {
  id: string;
  created_at: string;
  status: OrderStatus;
  paid_at: string | null;
  started_at?: string | null;
  delivered_at?: string | null;
  total_eur: number;
  /** From supabase/007_packages.sql (absent until it runs; then the package is tagged in front of the story). */
  package?: string | null;
  video: boolean;
  express: boolean;
  recipient_name: string;
  story: string;
  occasion: string | null;
  music_style: string | null;
  event_date: string | null;
  customer_name: string | null;
  customer_email: string;
  customer_phone: string | null;
  // From supabase/003_ads_tracking.sql (absent until that migration runs).
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  fbclid?: string | null;
  landing_page?: string | null;
  tracking_consent?: boolean | null;
  meta_fbp?: string | null;
  meta_fbc?: string | null;
  client_ip?: string | null;
  client_ua?: string | null;
  source_url?: string | null;
  // From supabase/004_payment_reminders.sql: ids of the scheduled "please pay" e-mails.
  reminder_ids?: string[] | null;
}

/** Ad attribution and Meta matching data saved with an order (columns from 003_ads_tracking.sql). */
export interface OrderTracking {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  fbclid: string | null;
  landing_page: string | null;
  tracking_consent: boolean;
  meta_fbp: string | null;
  meta_fbc: string | null;
  client_ip: string | null;
  client_ua: string | null;
  source_url: string | null;
}

// Accepts both "https://x.supabase.co" and the REST URL "https://x.supabase.co/rest/v1/".
const url = () => process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;

export const dbEnabled = () => !!(url() && key());

async function rest(path: string, init: RequestInit & { prefer?: string } = {}) {
  const k = key()!;
  const headers: Record<string, string> = { apikey: k, "Content-Type": "application/json" };
  // Legacy service_role keys are JWTs and also go in Authorization; new sb_secret_ keys only need `apikey`.
  if (k.startsWith("eyJ")) headers.Authorization = `Bearer ${k}`;
  if (init.prefer) headers.Prefer = init.prefer;
  return fetch(`${url()}/rest/v1/${path}`, { ...init, headers, cache: "no-store" });
}

/** Strips the leading "#" used for display: "#PJ-8370" → "PJ-8370". */
export const dbId = (orderId: string) => orderId.replace(/^#/, "");

export async function insertOrder(
  orderId: string,
  o: OrderPayload,
  total: number,
  tracking?: OrderTracking,
): Promise<"ok" | "duplicate" | "error"> {
  const base = {
    id: dbId(orderId),
    total_eur: total,
    package: o.package,
    video: o.video,
    express: o.express,
    recipient_name: o.recipientName,
    story: o.storyDetails,
    occasion: o.occasion || null,
    music_style: o.musicStyle || null,
    event_date: o.eventDate || null,
    customer_name: o.customerName || null,
    customer_email: o.customerEmail,
    customer_phone: o.customerPhone || null,
  };
  const post = (row: object) => rest("orders", { method: "POST", prefer: "return=minimal", body: JSON.stringify(row) });

  let res = await post(tracking ? { ...base, ...tracking } : base);
  // 007_packages.sql not run yet → save without the column and keep the package as a tag in front of the story.
  if (res.status === 400) {
    const text = await res.clone().text();
    if (/package/i.test(text)) {
      console.warn("[db] package column missing, run supabase/007_packages.sql. Tagging the story instead.");
      const { package: pkg, ...rest } = base;
      const tagged = { ...rest, story: `[paket:${pkg}] ${cleanStory(rest.story)}` };
      res = await post(tracking ? { ...tagged, ...tracking } : tagged);
    }
  }
  // 003_ads_tracking.sql not run yet → PostgREST rejects the unknown columns. Save the order without them.
  if (tracking && res.status === 400) {
    const text = await res.text();
    if (/column|PGRST204/i.test(text)) {
      console.warn("[db] tracking columns missing, run supabase/003_ads_tracking.sql. Saving order without them.");
      res = await post(base);
    } else {
      console.error("[db] insert failed:", res.status, text);
      return "error";
    }
  }
  if (res.ok) return "ok";
  if (res.status === 409) return "duplicate";
  console.error("[db] insert failed:", res.status, await res.text());
  return "error";
}

export async function getOrder(id: string): Promise<OrderRow | null> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}&select=*`);
  if (!res.ok) {
    console.error("[db] read failed:", res.status, await res.text());
    return null;
  }
  const rows = (await res.json()) as OrderRow[];
  return rows[0] ?? null;
}

/** Marks a pending order as paid. Returns the updated row, or null if it was missing or already paid. */
export async function markPaid(id: string): Promise<OrderRow | null> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}&status=eq.ceka_uplatu`, {
    method: "PATCH",
    prefer: "return=representation",
    body: JSON.stringify({ status: "placeno", paid_at: new Date().toISOString() }),
  });
  if (!res.ok) {
    console.error("[db] update failed:", res.status, await res.text());
    return null;
  }
  const rows = (await res.json()) as OrderRow[];
  return rows[0] ?? null;
}

/** Orders for the admin board: everything not delivered, plus deliveries from the last few days. */
export async function listOrders(): Promise<{ ok: true; rows: OrderRow[] } | { ok: false; error: string }> {
  const since = new Date(Date.now() - DELIVERED_VISIBLE_DAYS * 86_400_000).toISOString();
  const q = new URLSearchParams({
    select: "*",
    or: `(status.neq.isporuceno,delivered_at.gte."${since}")`,
    order: "created_at.desc",
    limit: "500",
  });
  const res = await rest(`orders?${q}`);
  if (!res.ok) {
    const text = await res.text();
    console.error("[db] list failed:", res.status, text);
    return { ok: false, error: text };
  }
  return { ok: true, rows: (await res.json()) as OrderRow[] };
}

/** Moves an order to another board column and stamps the matching timestamps. */
export async function updateStatus(prev: OrderRow, status: OrderStatus): Promise<OrderRow | null> {
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { status };
  if (status === "ceka_uplatu") Object.assign(patch, { paid_at: null, started_at: null, delivered_at: null });
  if (status === "placeno") Object.assign(patch, { paid_at: prev.paid_at ?? now, started_at: null, delivered_at: null });
  if (status === "u_izradi")
    Object.assign(patch, { paid_at: prev.paid_at ?? now, started_at: prev.started_at ?? now, delivered_at: null });
  if (status === "isporuceno")
    Object.assign(patch, { paid_at: prev.paid_at ?? now, started_at: prev.started_at ?? now, delivered_at: now });

  const res = await rest(`orders?id=eq.${encodeURIComponent(prev.id)}`, {
    method: "PATCH",
    prefer: "return=representation",
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    console.error("[db] status update failed:", res.status, await res.text());
    return null;
  }
  const rows = (await res.json()) as OrderRow[];
  return rows[0] ?? null;
}

/** Remembers the scheduled reminder e-mails of an order, so they can be cancelled once it is paid. */
export async function saveReminderIds(id: string, ids: string[]): Promise<boolean> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}`, {
    method: "PATCH",
    body: JSON.stringify({ reminder_ids: ids }),
  });
  if (!res.ok) console.error("[db] saving reminder ids failed:", res.status, await res.text());
  return res.ok;
}
