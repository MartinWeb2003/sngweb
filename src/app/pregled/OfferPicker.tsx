"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronDown, FileText, ShieldCheck } from "lucide-react";
import { formatPrice } from "@/config/site";
import type { Package, PackageId } from "@/config/packages";
import { track } from "@/lib/analytics";
import { InAppHint } from "./InAppHint";

interface PdfAddon {
  price: number;
  name: string;
  short: string;
  includedIn: PackageId[];
}

/**
 * Package choice under the preview, plus the lyrics PDF add-on; the pay button opens checkout for the choice
 * (/plati?…&p=…&pdf=1). The server sets the price again, this only shows it. Only the `main` packages show at
 * first (fewer choices on a phone); the rest and the PDF sit behind "Više opcija".
 */
export function OfferPicker({
  offers,
  initial,
  payBase,
  note,
  pdf,
  sale,
  main,
}: {
  offers: Package[];
  initial: PackageId;
  payBase: string;
  note: string;
  pdf?: PdfAddon | null;
  /** Holiday sale label while it runs: struck-through prices and a strip above the packages. */
  sale?: { name: string; endsLabel: string } | null;
  /** Packages shown before "Više opcija" (all when missing). */
  main?: PackageId[];
}) {
  const [sel, setSel] = useState<PackageId>(offers.some((o) => o.id === initial) ? initial : offers[0].id);
  const [pdfOn, setPdfOn] = useState(false);
  const pkg = offers.find((o) => o.id === sel) ?? offers[0];
  const pdfIncluded = !!pdf && pdf.includedIn.includes(pkg.id);
  const addPdf = !!pdf && pdfOn && !pdfIncluded;
  const total = pkg.price + (addPdf ? pdf.price : 0);
  const extra = main ? offers.filter((o) => !main.includes(o.id)) : [];
  const [more, setMore] = useState(extra.some((o) => o.id === sel));
  const shown = more ? offers : offers.filter((o) => !extra.includes(o));
  const hasMore = extra.length > 0 || !!pdf;

  return (
    <div>
      {sale && (
        <p className="mb-4 flex items-center justify-center gap-2 rounded-2xl bg-night px-4 py-2.5 text-center text-sm font-semibold text-white">
          <span aria-hidden="true">🎄</span>
          <span>
            <span className="text-amber">{sale.name}</span> do {sale.endsLabel}
          </span>
        </p>
      )}
      {offers.length > 1 && (
        <div role="radiogroup" aria-label="Paket" className="grid gap-2.5">
          {shown.map((o) => {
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
                    {o.was && (
                      <span className="flex items-center justify-end gap-1.5 text-xs">
                        <span className="rounded bg-amber px-1 font-bold text-ink">−{Math.round((1 - o.price / o.was) * 100)} %</span>
                        <s className="text-ink-soft">{formatPrice(o.was)}</s>
                      </span>
                    )}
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
      {hasMore && !more && (
        <button
          type="button"
          onClick={() => setMore(true)}
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
        >
          Više opcija{extra.length ? `: ${extra.map((o) => o.name.toLowerCase()).join(", ")}` : ""}
          {pdf ? `${extra.length ? "," : ":"} tekst za ispis` : ""} <ChevronDown className="size-4" aria-hidden="true" />
        </button>
      )}
      {pdf && (more || !hasMore) && (
        <label
          className={`mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-4 transition-colors ${
            addPdf || pdfIncluded ? "border-coral bg-coral/5" : "border-line bg-white hover:border-ink/25"
          } ${pdfIncluded ? "cursor-default" : ""}`}
        >
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-coral"
            checked={addPdf || pdfIncluded}
            disabled={pdfIncluded}
            onChange={(e) => setPdfOn(e.target.checked)}
          />
          <FileText className="size-6 shrink-0 text-coral" aria-hidden="true" />
          <span className="flex-1">
            <b className="block font-display text-base">{pdf.name}</b>
            <span className="text-xs text-ink-soft">{pdf.short}</span>
          </span>
          <b className="font-display text-lg">{pdfIncluded ? "uključeno" : `+${formatPrice(pdf.price)}`}</b>
        </label>
      )}
      <div className="mt-5">
        <InAppHint />
      </div>
      <a
        href={`${payBase}&p=${pkg.id}${addPdf ? "&pdf=1" : ""}`}
        onClick={() => track("preview_buy", { paket: pkg.id, ...(addPdf && { pdf: "da" }) })}
        className="flex min-h-14 w-full animate-glow items-center justify-center gap-2 rounded-full bg-coral px-6 text-lg font-semibold text-white hover:bg-coral-dark"
      >
        Uzmi {pkg.cta}
        {addPdf ? " + tekst" : ""} za {formatPrice(total)} <ArrowRight className="size-5" />
      </a>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-ink-soft">
        <ShieldCheck className="size-4 shrink-0 text-emerald-600" /> Kartica, Apple Pay ili Google Pay · {note}
      </p>
    </div>
  );
}
