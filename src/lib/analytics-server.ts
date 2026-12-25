import "server-only";
import { createHash } from "node:crypto";

/**
 * Server side of the cookieless analytics: builds and stores rows in public.events (supabase/006_analytics.sql).
 * The visitor id is a hash of IP + user agent + a daily salt, so no IP is stored and nobody can be followed
 * across days. Failures are logged and ignored: analytics never breaks a request.
 */

export type EventName = "pageview" | "form_view" | "form_start" | "package_pick" | "form_step" | "preview_view" | "preview_play" | "preview_end" | "preview_buy" | "preview_inapp" | "preview_version" | "preview_why" | "checkout_back" | "gift_view" | "gift_play" | "gift_share" | "checkout_open" | "order" | "paid";

export interface EventRow {
  name: EventName;
  path?: string | null;
  visitor?: string | null;
  entry?: boolean;
  source?: string | null;
  campaign?: string | null;
  device?: string | null;
  country?: string | null;
  props?: Record<string, unknown> | null;
}

const base = () => process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
export const analyticsEnabled = () => !!(base() && key());

function headers(): Record<string, string> {
  const k = key()!;
  const h: Record<string, string> = { apikey: k, "Content-Type": "application/json" };
  if (k.startsWith("eyJ")) h.Authorization = `Bearer ${k}`;
  return h;
}

export const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pagespeed|vercel|curl|wget|python|node-fetch|axios|go-http|monitor|uptime/i;

const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "";
const uaOf = (req: Request) => req.headers.get("user-agent") ?? "";

export function visitorId(req: Request) {
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ORDER_CONFIRM_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "mp";
  return createHash("sha256").update(`${salt}|${day}|${ipOf(req)}|${uaOf(req)}`).digest("base64url").slice(0, 16);
}

export function deviceOf(ua: string) {
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobitel";
  return "računalo";
}

/** Facts about the request every event gets: hashed visitor, device, country (Vercel header). */
export function requestFacts(req: Request) {
  return {
    visitor: visitorId(req),
    device: deviceOf(uaOf(req)),
    country: req.headers.get("x-vercel-ip-country")?.slice(0, 2) || null,
  };
}

/** In-app browsers say where the click came from even when the referrer is empty. */
export function appSource(ua: string) {
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/TikTok|musical_ly|BytedanceWebview/i.test(ua)) return "tiktok";
  return null;
}

export async function recordEvent(row: EventRow) {
  if (!analyticsEnabled()) return;
  try {
    const res = await fetch(`${base()}/rest/v1/events`, {
      method: "POST",
      headers: { ...headers(), Prefer: "return=minimal" },
      body: JSON.stringify(row),
      cache: "no-store",
    });
    if (!res.ok) console.error(`[analytics] insert ${res.status}: ${(await res.text()).slice(0, 200)}`);
  } catch (e) {
    console.error("[analytics] insert failed", e);
  }
}

export interface StoredEvent {
  at: string;
  name: EventName;
  path: string | null;
  visitor: string | null;
  entry: boolean;
  source: string | null;
  campaign: string | null;
  device: string | null;
  country: string | null;
  props: Record<string, unknown> | null;
}

/** All events since `since`, paged past PostgREST's 1000-row limit (capped at 200k rows). */
export async function listEvents(since: Date): Promise<{ ok: true; rows: StoredEvent[] } | { ok: false; error: string }> {
  const rows: StoredEvent[] = [];
  const page = 1000;
  for (let offset = 0; offset < 200_000; offset += page) {
    const q = `events?select=at,name,path,visitor,entry,source,campaign,device,country,props&at=gte.${encodeURIComponent(since.toISOString())}&order=id.asc&limit=${page}&offset=${offset}`;
    const res = await fetch(`${base()}/rest/v1/${q}`, { headers: headers(), cache: "no-store" });
    if (!res.ok) return { ok: false, error: `${res.status} ${(await res.text()).slice(0, 200)}` };
    const batch = (await res.json()) as StoredEvent[];
    rows.push(...batch);
    if (batch.length < page) break;
  }
  return { ok: true, rows };
}
