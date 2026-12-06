import { getAttribution } from "./attribution";
import { getConsent, readCookie } from "./consent";

/**
 * Browser side of Meta tracking. Nothing here runs or loads before the visitor accepts cookies.
 * Every event gets an event_id; the Conversions API sends the same id from the server, so Meta counts it once.
 * Client only.
 */

export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[][]; loaded?: boolean; version?: string; push?: unknown };

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let loaded = false;

/** Injects Meta's fbevents.js (the standard base code) and inits the pixel. Only call after consent. */
export function loadPixel() {
  if (loaded || !PIXEL_ID || typeof window === "undefined") return;
  loaded = true;
  if (!window.fbq) {
    const q: unknown[][] = [];
    const fbq: Fbq = (...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod(...args);
      else q.push(args);
    };
    fbq.queue = q;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    window.fbq = fbq;
    window._fbq = fbq;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  window.fbq("consent", "grant");
  window.fbq("init", PIXEL_ID);
}

/** Visitor withdrew consent: stop the pixel and delete Meta's first-party cookies. */
export function revokePixel() {
  window.fbq?.("consent", "revoke");
  const host = location.hostname;
  const domains = ["", `; Domain=${host}`, `; Domain=.${host.replace(/^www\./, "")}`];
  for (const name of ["_fbp", "_fbc"]) {
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; Path=/${d}`;
  }
}

export const newEventId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** _fbc cookie, or one built from the fbclid we kept from the ad click (Meta's documented fbc format). */
export function currentFbc(): string | undefined {
  const cookie = readCookie(document.cookie, "_fbc");
  if (cookie) return cookie;
  const a = getAttribution();
  return a?.fbclid ? `fb.1.${a.fbclidAt ?? Date.now()}.${a.fbclid}` : undefined;
}

export const trackingAllowed = () => !!PIXEL_ID && getConsent() === "granted";

/**
 * Sends one event to the pixel. With `capi: true` the same event (same event_id) also goes to /api/meta,
 * which forwards it to the Conversions API. Order events (InitiateCheckout, Lead) are sent to the CAPI by
 * /api/order itself, with the e-mail for better matching, so they pass `capi: false` and a fixed eventId.
 */
export function trackEvent(
  name: "PageView" | "ViewContent" | "InitiateCheckout" | "Lead" | "Purchase",
  params: Record<string, unknown> = {},
  opts: { eventId?: string; capi?: boolean } = {},
) {
  if (!trackingAllowed()) return;
  loadPixel();
  const eventId = opts.eventId ?? newEventId();
  window.fbq?.("track", name, params, { eventID: eventId });
  if (opts.capi) {
    const body = JSON.stringify({
      event_name: name,
      event_id: eventId,
      event_source_url: location.href,
      custom_data: params,
      fbc: currentFbc(),
    });
    try {
      fetch("/api/meta", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    } catch {
      /* tracking must never break the page */
    }
  }
}
