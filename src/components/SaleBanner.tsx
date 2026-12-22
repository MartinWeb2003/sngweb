"use client";

import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import { formatPrice, saleOn, showPrices, siteConfig } from "@/config/site";
import { fromPrice, PACKAGES } from "@/config/packages";
import { parts, useNow } from "@/lib/useNow";

const pad = (n: number) => String(n).padStart(2, "0");
const FLAKES = [6, 17, 29, 41, 53, 64, 76, 88, 95];

function Unit({
  v,
  l,
  className = "",
}: {
  v: number | string;
  l: string;
  className?: string;
}) {
  return (
    <span
      className={`min-w-[2.1rem] flex-col items-center rounded-lg bg-white/10 px-1 py-0.5 leading-none sm:min-w-[2.6rem] ${className || "flex"}`}
    >
      <span className="font-display text-sm font-extrabold tabular-nums text-white sm:text-base">
        {v}
      </span>
      <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/55">
        {l}
      </span>
    </span>
  );
}

/** Top strip during the sale: the deal, the real deadline as a live countdown, and a button to the form. */
export function SaleBanner() {
  const s = siteConfig.sale;
  const now = useNow(1000);
  if (!saleOn(now ? new Date(now) : undefined)) return null;
  const t = now === null ? null : parts(new Date(s.endsAt).getTime() - now);
  const duo = PACKAGES.find((p) => p.seasonal)!;
  // Without prices: the holiday prices are still real and end with the countdown, they just show on the preview page.
  const priced = showPrices();

  return (
    <div className="relative z-50 overflow-hidden bg-night text-white">
      {/* Slow snowfall behind the content. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {FLAKES.map((x, i) => (
          <span
            key={x}
            className="absolute top-0 animate-snow text-xs text-white"
            style={{
              left: `${x}%`,
              animationDelay: `${(i * 1.7) % 9}s`,
              animationDuration: `${7 + (i % 4) * 1.5}s`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      <Link
        href={priced ? "/#cijene" : "/#narudzba-forma"}
        className="group relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-1.5 px-3 py-2 sm:justify-center sm:px-6 sm:py-2.5"
      >
        <span className="flex items-center gap-2">
          <span className="rotate-[-4deg] rounded-md bg-amber px-1.5 py-1 font-display text-sm font-extrabold leading-none text-ink">
            {priced ? `2 za ${formatPrice(duo.price)}` : "Popust"}
          </span>
          <span className="text-sm leading-tight">
            <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-amber">
              🎄 <span className="sm:hidden">{s.shortName}</span>
              <span className="hidden sm:inline">{s.name}</span>
            </span>
            {priced ? (
              <span className="font-semibold">
                2 pjesme s videom{" "}
                {duo.was && (
                  <s className="font-normal text-white/50">
                    {formatPrice(duo.was)}
                  </s>
                )}{" "}
                <span className="font-display text-lg font-extrabold text-amber">
                  {formatPrice(duo.price)}
                </span>
              </span>
            ) : (
              <span className="font-semibold">
                Sve pjesme po blagdanskoj cijeni
              </span>
            )}
          </span>
        </span>

        {priced && (
          <span className="hidden items-center gap-1.5 rounded-full border border-white/20 px-3 py-1 text-sm lg:inline-flex">
            <Zap className="size-4 text-amber" aria-hidden="true" />
            paketi već od{" "}
            <b className="text-amber">{formatPrice(fromPrice())}</b>, gotovo
            isti dan
          </span>
        )}

        <span
          className="flex items-center gap-1 sm:gap-1.5"
          aria-label={`Akcija vrijedi do ${s.endsLabel}`}
        >
          <span className="mr-1 hidden text-xs leading-tight text-white/60 sm:inline">
            Još
            <br />
            samo
          </span>
          {t ? (
            <>
              <Unit v={t.d} l="dana" />
              <Unit v={pad(t.h)} l="sati" />
              <Unit v={pad(t.m)} l="min" />
              <Unit v={pad(t.s)} l="sek" className="hidden sm:flex" />
            </>
          ) : (
            <span className="text-sm font-semibold">do {s.endsLabel}</span>
          )}
        </span>

        <span className="relative hidden min-h-9 items-center gap-1 overflow-hidden rounded-full bg-coral px-4 text-sm font-bold group-hover:bg-coral-dark sm:inline-flex">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1/3 animate-shine bg-white/30"
          />
          <span className="relative">{priced ? "Iskoristi" : "Poslušaj"}</span>
          <ArrowRight className="relative size-4 transition-transform group-hover:translate-x-0.5" />
        </span>

        {priced && (
          <span className="w-full text-center text-xs text-white/80 lg:hidden">
            <Zap
              className="mb-0.5 inline size-3.5 text-amber"
              aria-hidden="true"
            />{" "}
            Paketi već od{" "}
            <b className="text-amber">{formatPrice(fromPrice())}</b>
            <span className="sm:hidden"> · Pogledaj →</span>
          </span>
        )}
      </Link>
    </div>
  );
}
