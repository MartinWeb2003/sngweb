import "server-only";
import { createHash } from "node:crypto";
import { consentFromCookie, readCookie } from "./consent";

/**
 * Meta Conversions API (server side). Needs NEXT_PUBLIC_META_PIXEL_ID and META_CAPI_ACCESS_TOKEN; without them
 * every call is a silent no-op. Events are only sent for visitors who accepted cookies, and always with the same
 * event_id as the browser pixel, so Meta deduplicates them.
 */

const pixelId = () => process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";
const token = () => process.env.META_CAPI_ACCESS_TOKEN?.trim() ?? "";
const graphVersion = () => process.env.META_GRAPH_API_VERSION?.trim() || "v23.0";

export const capiEnabled = () => !!(pixelId() && token());

export type CapiEventName = "PageView" | "ViewContent" | "InitiateCheckout" | "Lead" | "Purchase";

/** What we know about the visitor from the HTTP request (cookies, IP, browser). */
export interface RequestContext {
  consent: boolean;
  ip?: string;
  ua?: string;
  fbp?: string;
  fbc?: string;
}

export function requestContext(req: Request): RequestContext {
  const cookie = req.headers.get("cookie");
  return {
    consent: consentFromCookie(cookie) === "granted",
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || undefined,
    ua: req.headers.get("user-agent") ?? undefined,
    fbp: readCookie(cookie, "_fbp"),
    fbc: readCookie(cookie, "_fbc"),
  };
}

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

/** Croatian numbers to E.164 digits without "+": "091 234 5678" → "385912345678". */
export function normalizePhone(raw?: string | null) {
  if (!raw) return undefined;
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = `385${d.slice(1)}`;
  return d.length >= 8 ? d : undefined;
}

export interface CapiEvent {
  name: CapiEventName;
  eventId: string;
  sourceUrl?: string;
  /** Unix seconds; defaults to now. */
  time?: number;
  ctx: Omit<RequestContext, "consent">;
  email?: string | null;
  phone?: string | null;
  customData?: Record<string, unknown>;
}

/** Sends one event. Never throws; returns true when Meta accepted it. */
export async function sendCapiEvent(ev: CapiEvent): Promise<boolean> {
  if (!capiEnabled()) return false;
  const email = ev.email?.trim().toLowerCase();
  const phone = normalizePhone(ev.phone);
  const user_data: Record<string, unknown> = {
    client_ip_address: ev.ctx.ip,
    client_user_agent: ev.ctx.ua,
    fbp: ev.ctx.fbp,
    fbc: ev.ctx.fbc,
    country: [sha256("hr")],
    ...(email && { em: [sha256(email)], external_id: [sha256(email)] }),
    ...(phone && { ph: [sha256(phone)] }),
  };
  for (const k of Object.keys(user_data)) if (user_data[k] === undefined) delete user_data[k];

  const body: Record<string, unknown> = {
    data: [
      {
        event_name: ev.name,
        event_time: ev.time ?? Math.floor(Date.now() / 1000),
        event_id: ev.eventId,
        action_source: "website",
        event_source_url: ev.sourceUrl,
        user_data,
        custom_data: ev.customData,
      },
    ],
  };
  const testCode = process.env.META_TEST_EVENT_CODE?.trim();
  if (testCode) body.test_event_code = testCode;

  try {
    const res = await fetch(
      `https://graph.facebook.com/${graphVersion()}/${encodeURIComponent(pixelId())}/events?access_token=${encodeURIComponent(token())}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      },
    );
    if (!res.ok) {
      console.error(`[capi] ${ev.name} ${ev.eventId} failed:`, res.status, (await res.text()).slice(0, 500));
      return false;
    }
    return true;
  } catch (e) {
    console.error(`[capi] ${ev.name} ${ev.eventId} error:`, e);
    return false;
  }
}

