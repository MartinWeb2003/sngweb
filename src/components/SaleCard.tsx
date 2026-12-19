"use client";

import { Gift, Zap } from "lucide-react";
import { formatPrice, salePercent, saleOn, siteConfig } from "@/config/site";
import { parts, useNow } from "@/lib/useNow";

/** Coupon-style sale card for the hero: the deal at a glance, a wobbling discount sticker and the real deadline. */
export function SaleCard({ className = "" }: { className?: string }) {
  const s = siteConfig.sale;
  const now = useNow(30_000);
  if (!saleOn(now ? new Date(now) : undefined)) return null;
  const t = now === null ? null : parts(new Date(s.endsAt).getTime() - now);

  return (
    <div className={`relative max-w-md ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -right-3 -top-5 z-10 flex size-[4.6rem] animate-wobble flex-col items-center justify-center rounded-full bg-amber text-ink shadow-[0_6px_0_rgba(27,21,18,0.15)] ring-4 ring-cream"
      >
        <span className="font-display text-xl font-extrabold leading-none">−{salePercent()}%</span>
        <span className="text-[9px] font-bold uppercase tracking-wider">akcija</span>
      </div>

      <div className="overflow-hidden rounded-3xl border-2 border-dashed border-coral bg-white shadow-[0_18px_40px_-22px_rgba(239,90,60,0.6)]">
        <div className="flex items-center gap-2 bg-coral py-2 pl-5 pr-20 text-xs font-bold uppercase tracking-[0.14em] text-white">
          <Gift className="size-4 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">{s.shortName}</span>
          <span className="hidden sm:inline">{s.name}</span>
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3 px-5 pb-4 pt-3">
          <div>
            <span className="block text-sm font-semibold text-ink-soft">Personalizirana pjesma</span>
            <span className="flex items-baseline gap-2">
              <s className="font-display text-xl font-bold text-ink-soft/60 decoration-coral decoration-[3px]">
                {formatPrice(siteConfig.pricing.baseSong)}
              </s>
              <span className="font-display text-5xl font-extrabold tracking-tight text-coral">{formatPrice(s.songPrice)}</span>
            </span>
          </div>
          {s.freeExpressWithVideo && (
            <div className="mb-1 flex items-center gap-2 rounded-2xl bg-amber-soft px-3 py-2 text-sm leading-tight">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber text-ink">
                <Zap className="size-4" aria-hidden="true" />
              </span>
              <span>
                Uz video <b>hitna izrada</b>
                <br />
                <b className="text-coral-dark">GRATIS</b> <span className="text-ink-soft">(+{formatPrice(siteConfig.pricing.expressAddon)})</span>
              </span>
            </div>
          )}
        </div>
        <div className="border-t border-dashed border-line px-5 py-2 text-xs font-semibold text-ink-soft">
          Vrijedi do {s.endsLabel}
          {t && (
            <>
              {" "}
              · još <span className="text-ink">{t.d} d {t.h} h</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
