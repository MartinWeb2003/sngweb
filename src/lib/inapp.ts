/**
 * Facebook, Instagram and Messenger open links in their own in-app browser, where Apple Pay and Google Pay
 * don't work (the apps inject scripts, so iOS and Android switch the wallets off). These helpers spot that
 * browser and build a link that opens the same page in Safari or Chrome. Client and server safe (no DOM use).
 */

export type InApp = "facebook" | "instagram" | null;

export function inAppOf(ua: string): InApp {
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger/i.test(ua)) return "facebook";
  return null;
}

export const isIos = (ua: string) => /iPhone|iPad|iPod/i.test(ua);
export const isAndroid = (ua: string) => /Android/i.test(ua);

/**
 * A link that leaves the in-app browser: Android opens Chrome through an intent (falls back to the same URL),
 * iOS 17+ understands x-safari-https://. Null where there is no reliable way (the buyer uses the ••• menu).
 */
export function externalUrl(url: string, ua: string): string | null {
  const u = new URL(url);
  if (isAndroid(ua)) {
    return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
  }
  if (isIos(ua)) return `x-safari-${url}`;
  return null;
}
