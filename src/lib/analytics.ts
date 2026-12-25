/**
 * Cookieless first-party analytics (browser side). Sends small beacons to /api/a, which stores them in our own
 * database (supabase/006_analytics.sql). Nothing is stored in the browser, so no consent is needed and every
 * visit counts, not only visitors who accepted cookies. Never sends anything the visitor typed. Client only.
 */

export type ClientEvent = "pageview" | "form_view" | "form_start" | "package_pick" | "form_step" | "preview_view" | "preview_play" | "preview_end" | "preview_buy" | "preview_inapp" | "preview_version" | "preview_why" | "checkout_back" | "gift_view" | "gift_play" | "gift_share";

let pageviews = 0;

export function track(name: ClientEvent, props?: Record<string, string | number | boolean>) {
  try {
    const q = new URLSearchParams(location.search);
    const entry = name === "pageview" && pageviews++ === 0;
    const body = JSON.stringify({
      n: name,
      // A gift page address opens the song, so only "/poklon" is recorded.
      p: location.pathname.startsWith("/poklon/") ? "/poklon" : location.pathname,
      e: entry || undefined,
      // Where the visit came from: only on the first page view of a visit.
      r: entry ? document.referrer || undefined : undefined,
      us: entry ? q.get("utm_source") || (q.get("fbclid") ? "facebook" : undefined) : undefined,
      uc: entry ? q.get("utm_campaign") || undefined : undefined,
      pr: props,
    });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/a", blob)) {
      fetch("/api/a", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch {
    /* analytics must never break the page */
  }
}
