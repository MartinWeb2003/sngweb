"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { captureAttribution } from "@/lib/attribution";
import { CONSENT_EVENT, CONSENT_OPEN_EVENT, getConsent, setConsent, type Consent } from "@/lib/consent";
import { loadPixel, PIXEL_ID, revokePixel, trackEvent } from "@/lib/meta-pixel";
import { PRESELECT_EVENT } from "@/lib/preselect";
import type { PreselectDetail } from "@/types/order";

function subscribeConsent(cb: () => void) {
  window.addEventListener(CONSENT_EVENT, cb);
  return () => window.removeEventListener(CONSENT_EVENT, cb);
}

/** Owner-only pages: no banner, no tracking. */
const PRIVATE = ["/admin", "/potvrda"];
/** Addresses that open someone's song or order: Meta never gets them, so there is nothing to ask consent for either. */
const NO_PIXEL = [...PRIVATE, "/pregled", "/hvala", "/poklon"];
const under = (pathname: string, list: string[]) => list.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Mounted once in the root layout: keeps the ad info (UTMs), shows the cookie banner,
 * and loads the Meta Pixel only after the visitor accepts. Sends a PageView on every route.
 */
export function Tracking() {
  const pathname = usePathname();
  const isPrivate = under(pathname, PRIVATE);
  const noPixel = under(pathname, NO_PIXEL);
  // The choice lives in a cookie; "unknown" on the server and during hydration, so static HTML never shows the banner.
  const consent = useSyncExternalStore(subscribeConsent, getConsent, () => "unknown" as const);
  const [reopened, setReopened] = useState(false);
  const bannerOpen = reopened || consent === null;

  useEffect(() => {
    captureAttribution();
    const onOpen = () => setReopened(true);
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  }, []);

  // Cookieless analytics (our own database, no consent needed): every page view and package pick.
  useEffect(() => {
    if (!isPrivate) track("pageview");
  }, [pathname, isPrivate]);
  useEffect(() => {
    const onPick = (e: Event) => {
      const d = (e as CustomEvent<PreselectDetail>).detail ?? {};
      track("package_pick", { paket: d.package ?? (d.video ? "standard" : "-"), ...(d.occasion ? { prigoda: d.occasion } : {}) });
    };
    window.addEventListener(PRESELECT_EVENT, onPick);
    return () => window.removeEventListener(PRESELECT_EVENT, onPick);
  }, []);

  // PageView on first load, on every client-side navigation, and right after the visitor accepts.
  useEffect(() => {
    if (consent !== "granted" || noPixel || !PIXEL_ID) return;
    loadPixel();
    trackEvent("PageView", {}, { capi: true });
  }, [consent, pathname, noPixel]);

  const choose = (c: Consent) => {
    if (c === "denied" && consent === "granted") revokePixel();
    setConsent(c);
    setReopened(false);
  };

  // No pixel configured → nothing to consent to.
  if (!bannerOpen || noPixel || !PIXEL_ID) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="kolacici-naslov"
      aria-describedby="kolacici-tekst"
      className="fixed inset-x-2 bottom-2 z-50 mx-auto flex max-w-2xl animate-rise flex-col gap-2 rounded-2xl border border-line bg-white p-3 shadow-[0_20px_50px_-20px_rgba(27,21,18,0.45)] sm:bottom-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
    >
      <h2 id="kolacici-naslov" className="sr-only">
        Kolačići
      </h2>
      <p id="kolacici-tekst" className="flex-1 text-[13px] leading-snug text-ink-soft">
        Smijemo li uz Meta kolačiće vidjeti koji te oglas doveo? Bez njih stranica radi jednako.{" "}
        <Link href="/privatnost#kolacici" className="font-semibold text-ink underline underline-offset-2">
          Više
        </Link>
      </p>
      {/* Both choices look and weigh the same: declining is as easy as accepting. */}
      <div className="grid shrink-0 grid-cols-2 gap-2">
        {(["denied", "granted"] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => choose(c)}
            className="min-h-11 rounded-full border-2 border-ink bg-white px-5 text-sm font-semibold text-ink hover:bg-cream"
          >
            {c === "denied" ? "Odbij" : "Prihvati"}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Footer link that reopens the banner. */
export function CookieSettingsButton({ className }: { className?: string }) {
  if (!PIXEL_ID) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))} className={className}>
      Postavke kolačića
    </button>
  );
}
