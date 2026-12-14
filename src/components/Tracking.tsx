"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";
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

/**
 * Mounted once in the root layout: keeps the ad info (UTMs), shows the cookie banner,
 * and loads the Meta Pixel only after the visitor accepts. Sends a PageView on every route.
 */
export function Tracking() {
  const pathname = usePathname();
  const isPrivate = PRIVATE.some((p) => pathname === p || pathname.startsWith(`${p}/`));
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
      track("package_pick", { paket: d.video ? "pjesma + video" : "pjesma", ...(d.express ? { express: true } : {}), ...(d.occasion ? { prigoda: d.occasion } : {}) });
    };
    window.addEventListener(PRESELECT_EVENT, onPick);
    return () => window.removeEventListener(PRESELECT_EVENT, onPick);
  }, []);

  // PageView on first load, on every client-side navigation, and right after the visitor accepts.
  useEffect(() => {
    if (consent !== "granted" || isPrivate || !PIXEL_ID) return;
    loadPixel();
    trackEvent("PageView", {}, { capi: true });
  }, [consent, pathname, isPrivate]);

  const choose = (c: Consent) => {
    if (c === "denied" && consent === "granted") revokePixel();
    setConsent(c);
    setReopened(false);
  };

  // No pixel configured → nothing to consent to.
  if (!bannerOpen || isPrivate || !PIXEL_ID) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="kolacici-naslov"
      aria-describedby="kolacici-tekst"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl animate-rise rounded-3xl border border-line bg-white p-5 shadow-[0_20px_50px_-20px_rgba(27,21,18,0.45)] sm:bottom-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-soft text-coral-dark">
          <Cookie className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id="kolacici-naslov" className="font-display text-base font-bold">
            Smijemo li koristiti kolačiće?
          </h2>
          <p id="kolacici-tekst" className="mt-1 text-sm leading-relaxed text-ink-soft">
            Uz tvoje dopuštenje koristimo Meta Pixel da vidimo koji nas oglasi dovode do tebe. Bez toga stranica radi
            jednako dobro. Odluku možeš promijeniti bilo kad u podnožju stranice.{" "}
            <Link href="/privatnost#kolacici" className="font-semibold text-ink underline underline-offset-2">
              Više o tome
            </Link>
          </p>
        </div>
      </div>
      {/* Both choices look and weigh the same: declining is as easy as accepting. */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => choose("denied")}
          className="min-h-12 rounded-full border-2 border-ink bg-white px-4 font-semibold text-ink hover:bg-cream"
        >
          Odbij
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className="min-h-12 rounded-full border-2 border-ink bg-white px-4 font-semibold text-ink hover:bg-cream"
        >
          Prihvati
        </button>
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
