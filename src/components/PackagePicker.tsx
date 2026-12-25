"use client";

import { Check } from "lucide-react";
import { formatPrice } from "@/config/site";
import { availablePackages, type PackageId } from "@/config/packages";

/** Package choice at the top of the order form: one radio card per package, the picked one shows what's inside. */
export function PackagePicker({
  value,
  onChange,
  error,
  hideLegend,
}: {
  value: PackageId;
  onChange: (id: PackageId) => void;
  error?: string;
  /** The order wizard already shows the title. */
  hideLegend?: boolean;
}) {
  const list = availablePackages();
  return (
    <fieldset>
      <legend className={hideLegend ? "sr-only" : "font-display text-base font-bold"}>Odaberi paket</legend>
      <div role="radiogroup" className={`grid gap-2.5 ${hideLegend ? "" : "mt-3"}`}>
        {list.map((p) => {
          const on = p.id === value;
          return (
            <label
              key={p.id}
              className={`relative block cursor-pointer rounded-2xl border-2 px-4 py-3 transition ${
                on ? "border-coral bg-coral/5" : "border-line hover:border-ink/30"
              }`}
            >
              <input
                type="radio"
                name="package"
                value={p.id}
                checked={on}
                onChange={() => onChange(p.id)}
                className="peer sr-only"
              />
              {p.badge && (
                <span
                  className={`absolute -top-2.5 right-3 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    p.seasonal ? "bg-ink text-white" : "bg-amber text-ink"
                  }`}
                >
                  {p.seasonal ? "🎉 " : ""}
                  {p.badge}
                </span>
              )}
              <span className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-4 ${
                    on ? "border-coral bg-coral text-white" : "border-ink/25"
                  }`}
                >
                  {on && <Check className="size-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="block text-xs text-ink-soft">{p.short}</span>
                </span>
                <span className="text-right leading-tight">
                  {p.was && <s className="block text-xs text-ink-soft">{formatPrice(p.was)}</s>}
                  <span className={`font-display text-xl font-extrabold tabular-nums ${on ? "text-coral" : ""}`}>{formatPrice(p.price)}</span>
                </span>
              </span>
              {on && (
                <ul className="mt-2.5 space-y-1 border-t border-coral/15 pl-9 pt-2.5 text-sm text-ink-soft">
                  {p.includes.map((x) => (
                    <li key={x} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden="true" /> {x}
                    </li>
                  ))}
                </ul>
              )}
            </label>
          );
        })}
      </div>
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
    </fieldset>
  );
}
