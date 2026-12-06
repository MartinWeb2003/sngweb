import type { Attribution } from "@/types/order";

/**
 * Which ad (or link) brought the visitor: utm_* tags and Meta's fbclid, kept for the browser session
 * (sessionStorage, first-party, never sent anywhere except with the order) so the order can say which ad sold.
 * Client only.
 */

const KEY = "mp_attr";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;

const clip = (v: string | null, max = 200) => (v ? v.trim().slice(0, max) : "");

/** Call once per page load. A new ad click (any utm_* or fbclid in the URL) replaces the stored values. */
export function captureAttribution() {
  try {
    const q = new URLSearchParams(location.search);
    const fresh = UTM_KEYS.some((k) => q.get(k)) || !!q.get("fbclid");
    if (!fresh && sessionStorage.getItem(KEY)) return;
    const a: Attribution = {
      utm_source: clip(q.get("utm_source")),
      utm_medium: clip(q.get("utm_medium")),
      utm_campaign: clip(q.get("utm_campaign")),
      utm_content: clip(q.get("utm_content")),
      fbclid: clip(q.get("fbclid"), 500),
      fbclidAt: q.get("fbclid") ? Date.now() : undefined,
      landing: clip(location.pathname + (q.get("prigoda") ? `?prigoda=${q.get("prigoda")}` : ""), 300),
    };
    sessionStorage.setItem(KEY, JSON.stringify(a));
  } catch {
    /* storage blocked (private mode): the order simply carries no ad info */
  }
}

export function getAttribution(): Attribution | undefined {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Attribution) : undefined;
  } catch {
    return undefined;
  }
}
