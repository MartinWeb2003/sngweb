"use client";

import { useState } from "react";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { formatPrice } from "@/config/site";
import type { Package, PackageId } from "@/config/packages";
import { track } from "@/lib/analytics";

/** Package choice under the preview; the pay button opens checkout for the chosen one (/plati?…&p=). */
export function OfferPicker({ offers, initial, payBase, note }: { offers: Package[]; initial: PackageId; payBase: string; note: string }) {
  const [sel, setSel] = useState<PackageId>(offers.some((o) => o.id === initial) ? initial : offers[0].id);
  const pkg = offers.find((o) => o.id === sel) ?? offers[0];

  return (
    <div>
      {offers.length > 1 && (
        <div role="radiogroup" aria-label="Paket" className="grid gap-2.5">
          {offers.map((o) => {
            const on = o.id === sel;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSel(o.id)}
                className={`relative rounded-2xl border-2 p-4 text-left transition-colors ${on ? "border-coral bg-coral/5" : "border-line bg-white hover:border-ink/25"}`}
              >
                {o.badge && (
                  <span className="absolute -top-2.5 right-4 rounded-full bg-amber px-2 py-0.5 text-[11px] font-bold text-ink">{o.badge}</span>
                )}
                <span className="flex items-center gap-3">
                  <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-coral bg-coral" : "border-ink/25"}`}>
                    {on && <Check className="size-3 text-white" strokeWidth={3} />}
                  </span>
                  <span className="flex-1">
                    <b className="block font-display text-base">{o.name}</b>
                    <span className="text-xs text-ink-soft">{o.short}</span>
                  </span>
                  <span className="text-right">
                    {o.was && <s className="block text-xs text-ink-soft">{formatPrice(o.was)}</s>}
                    <b className={`font-display text-xl ${on ? "text-coral" : ""}`}>{formatPrice(o.price)}</b>
                  </span>
                </span>
                {on && (
                  <ul className="mt-3 space-y-1.5 border-t border-coral/20 pt-3 text-sm">
                    {o.includes.map((x) => (
                      <li key={x} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden="true" /> {x}
                      </li>
                    ))}
                  </ul>
                )}
              </button>
            );
          })}
        </div>
      )}
      {offers.length === 1 && (
        <ul className="space-y-2 text-sm">
          {pkg.includes.map((x) => (
            <li key={x} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden="true" /> {x}
            </li>
          ))}
        </ul>
      )}
      <a
        href={`${payBase}&p=${pkg.id}`}
        onClick={() => track("preview_buy", { paket: pkg.id })}
        className="mt-5 flex min-h-14 w-full animate-glow items-center justify-center gap-2 rounded-full bg-coral px-6 text-lg font-semibold text-white hover:bg-coral-dark"
      >
        Uzmi {pkg.name.toLowerCase()} za {formatPrice(pkg.price)} <ArrowRight className="size-5" />
      </a>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-ink-soft">
        <ShieldCheck className="size-4 shrink-0 text-emerald-600" /> Kartica, Apple Pay ili Google Pay · {note}
      </p>
    </div>
  );
}
