"use client";

import { ArrowRight, Gift } from "lucide-react";
import { formatPrice, saleOn, siteConfig } from "@/config/site";
import { availablePackages, fromPrice } from "@/config/packages";
import { preselect } from "@/lib/preselect";
import { parts, useNow } from "@/lib/useNow";

/** Hero price card: the packages at a glance with an "od 7 €" sticker, plus the holiday bundle while it runs. */
export function SaleCard({ className = "" }: { className?: string }) {
  const now = useNow(30_000);
  const holiday = saleOn(now ? new Date(now) : undefined);
  const list = availablePackages(now ? new Date(now) : undefined);
  const core = list.filter((p) => !p.seasonal);
  const duo = holiday ? list.find((p) => p.seasonal) : undefined;
  const t = now === null ? null : parts(new Date(siteConfig.sale.endsAt).getTime() - now);

  return (
    <div className={`relative max-w-md ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -right-3 -top-5 z-10 flex size-[4.6rem] animate-wobble flex-col items-center justify-center rounded-full bg-amber text-ink shadow-[0_6px_0_rgba(27,21,18,0.15)] ring-4 ring-cream"
      >
        <span className="text-[10px] font-bold uppercase tracking-wider">već od</span>
        <span className="font-display text-xl font-extrabold leading-none">{formatPrice(fromPrice())}</span>
      </div>

      <div className="overflow-hidden rounded-3xl border-2 border-dashed border-coral bg-white shadow-[0_18px_40px_-22px_rgba(239,90,60,0.6)]">
        <div className="flex items-center gap-2 bg-coral py-2 pl-5 pr-20 text-xs font-bold uppercase tracking-[0.14em] text-white">
          <Gift className="size-4 shrink-0" aria-hidden="true" /> Paketi, sve uključeno
        </div>
        <ul className="divide-y divide-line px-5">
          {core.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => preselect({ package: p.id })}
                className="group flex w-full items-center gap-3 py-2.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-semibold">
                    {p.name}
                    {p.badge && <span className="rounded-full bg-amber px-1.5 py-0.5 text-[10px] font-bold">{p.badge}</span>}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">{p.short}</span>
                </span>
                <span className={`font-display text-xl font-extrabold tabular-nums ${p.badge ? "text-coral" : ""}`}>{formatPrice(p.price)}</span>
                <ArrowRight className="size-4 text-ink-soft transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {duo && (
          <button
            type="button"
            onClick={() => preselect({ package: duo.id })}
            className="flex w-full items-center gap-3 bg-night px-5 py-3 text-left text-white"
          >
            <span className="text-2xl" aria-hidden="true">
              🎄
            </span>
            <span className="min-w-0 flex-1 text-sm leading-tight">
              <b className="text-amber">{siteConfig.sale.name}:</b> {duo.name.toLowerCase()} s videom
              <span className="block text-xs text-white/60">
                do {siteConfig.sale.endsLabel}
                {t && <> · još {t.d} d {t.h} h</>}
              </span>
            </span>
            <span className="text-right leading-tight">
              {duo.was && <s className="block text-xs text-white/50">{formatPrice(duo.was)}</s>}
              <span className="font-display text-xl font-extrabold text-amber">{formatPrice(duo.price)}</span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
