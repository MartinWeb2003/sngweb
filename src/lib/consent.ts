/**
 * Cookie consent. The choice lives in a first-party cookie (`mp_consent=1|0`), so the server can read it too
 * (the Conversions API only sends events for visitors who accepted). Remembering the choice is strictly
 * necessary, so this cookie itself needs no consent. Safe to import on client and server.
 */

export const CONSENT_COOKIE = "mp_consent";
/** Fired on window when the visitor accepts or declines. detail: "granted" | "denied". */
export const CONSENT_EVENT = "mp:consent";
/** Fired on window to reopen the banner (footer "Postavke kolačića"). */
export const CONSENT_OPEN_EVENT = "mp:consent-open";

export type Consent = "granted" | "denied";

const MAX_AGE = 60 * 60 * 24 * 180; // 6 months, then we ask again

/** Reads a cookie value from a raw Cookie header (server) or document.cookie (client). */
export function readCookie(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return part.slice(i + 1).trim();
      }
    }
  }
  return undefined;
}

export const consentFromCookie = (header: string | null | undefined): Consent | null => {
  const v = readCookie(header, CONSENT_COOKIE);
  return v === "1" ? "granted" : v === "0" ? "denied" : null;
};

/* ───────── client only ───────── */

export function getConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  return consentFromCookie(document.cookie);
}

export function setConsent(c: Consent) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${c === "granted" ? "1" : "0"}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: c }));
}

export const openConsentBanner = () => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
