"use client";

import { ArrowRight, Check } from "lucide-react";
import { formatPrice, siteConfig } from "@/config/site";
import { availablePackages } from "@/config/packages";
import { preselect } from "@/lib/preselect";

/** "Paketi i cijene": one card per package; the button picks it in the order form and scrolls there. */
export function Pricing() {
  const list = availablePackages();
  const core = list.filter((p) => !p.seasonal);
  const seasonal = list.find((p) => p.seasonal);

  return (
    <section id="cijene" className="scroll-mt-16 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">Paketi i cijene</h2>
          <p className="mt-3 text-lg leading-relaxed text-ink-soft">Jedna cijena, sve uključeno. Bez dodataka i skrivenih troškova.{siteConfig.preview.enabled && " Plaćaš tek kad besplatno poslušaš pregled."}</p>
        </div>

        <ul className="mt-12 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {core.map((p) => {
            const hero = p.id === "standard";
            return (
              <li
                key={p.id}
                className={`relative flex flex-col rounded-3xl p-6 sm:p-7 ${
                  hero
                    ? "bg-night text-white shadow-[0_24px_50px_-24px_rgba(24,19,31,0.7)] lg:-my-4 lg:py-10"
                    : "border border-line bg-white"
                }`}
              >
                {p.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber px-3 py-1 text-xs font-bold text-ink">
                    {p.badge}
                  </span>
                )}
                <h3 className="font-display text-xl font-bold">{p.name}</h3>
                <p className={`mt-1 text-sm ${hero ? "text-white/65" : "text-ink-soft"}`}>{p.short}</p>
                <p className="mt-5 flex items-baseline gap-1">
                  <span className={`font-display text-5xl font-extrabold tracking-tight ${hero ? "text-amber" : ""}`}>{formatPrice(p.price)}</span>
                </p>
                <p className={`mt-1 text-xs font-semibold ${hero ? "text-white/60" : "text-ink-soft"}`}>Gotovo {p.delivery}</p>
                <ul className={`mt-6 space-y-2.5 text-sm ${hero ? "text-white/85" : ""}`}>
                  {p.includes.map((x) => (
                    <li key={x} className="flex items-start gap-2">
                      <Check className={`mt-0.5 size-4 shrink-0 ${hero ? "text-amber" : "text-coral"}`} aria-hidden="true" /> {x}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <button
                    type="button"
                    onClick={() => preselect({ package: p.id })}
                    className={`group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full font-semibold ${
                      hero ? "bg-coral text-white hover:bg-coral-dark" : "border-2 border-ink/15 hover:border-ink/40"
                    }`}
                  >
                    Odaberi <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {seasonal && (
          <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-coral bg-white p-6 text-center sm:flex-row sm:text-left">
            <span className="text-4xl" aria-hidden="true">
              🎄
            </span>
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-coral">
                {siteConfig.sale.name} · do {siteConfig.sale.endsLabel}
              </p>
              <p className="mt-1 font-display text-xl font-bold">
                {seasonal.name}: {seasonal.short.toLowerCase()} za{" "}
                {seasonal.was && <s className="font-normal text-ink-soft">{formatPrice(seasonal.was)}</s>}{" "}
                <span className="text-coral">{formatPrice(seasonal.price)}</span>
              </p>
              <p className="mt-1 text-sm text-ink-soft">Za mamu i tatu, kumove ili dvoje prijatelja. Hitna izrada uključena.</p>
            </div>
            <button
              type="button"
              onClick={() => preselect({ package: seasonal.id })}
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-coral px-6 font-semibold text-white hover:bg-coral-dark"
            >
              Uzmi 2 pjesme <ArrowRight className="size-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
