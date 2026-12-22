"use client";

import { useSyncExternalStore } from "react";
import { ExternalLink } from "lucide-react";
import { externalUrl, inAppOf, isIos, type InApp } from "@/lib/inapp";
import { track } from "@/lib/analytics";

/**
 * Shown only inside the Facebook / Instagram browser: Apple Pay and Google Pay work there only after the page
 * is opened in Safari or Chrome, so we offer a one-tap way out (and the ••• menu as the fallback).
 */
const noop = () => () => {};

export function InAppHint() {
  // User agent on the client, "" while rendering on the server (no hint there).
  const ua = useSyncExternalStore(noop, () => navigator.userAgent, () => "");
  const app: InApp = ua ? inAppOf(ua) : null;
  const ios = isIos(ua);
  let href: string | null = null;
  if (app) {
    // Drop "nazad" so the opened page doesn't count as a return from checkout.
    const u = new URL(location.href);
    u.searchParams.delete("nazad");
    href = externalUrl(u.toString(), ua);
  }

  if (!app) return null;
  const where = app === "instagram" ? "Instagrama" : "Facebooka";
  const browser = ios ? "Safariju" : "Chromeu";
  return (
    <div className="mb-4 rounded-2xl border border-line bg-cream p-4 text-sm">
      <p className="font-semibold text-ink">Plaćaš iz {where}? Apple Pay i Google Pay rade tek u pregledniku.</p>
      {href && (
        <a
          href={href}
          onClick={() => track("preview_inapp", { app })}
          className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-white px-5 font-semibold text-ink hover:bg-ink hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden="true" /> Otvori u {browser}
        </a>
      )}
      <p className="mt-2 text-ink-soft">
        {href ? "Ne otvara se? " : ""}Dodirni <b className="text-ink">•••</b> gore desno pa <b className="text-ink">Otvori u pregledniku</b>. Karticom možeš platiti i ovdje.
      </p>
    </div>
  );
}
