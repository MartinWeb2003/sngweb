"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";
import { formatPrice } from "@/config/site";
import type { Package } from "@/config/packages";
import { useChoice } from "./choice";

const REASONS = [
  { id: "glas", label: "Glas ili glazba" },
  { id: "tekst", label: "Tekst" },
  { id: "cijena", label: "Cijena" },
  { id: "gledam", label: "Samo gledam" },
] as const;

type Reason = (typeof REASONS)[number]["id"];

/** One tap after the preview has been heard to its end: what holds the buyer back. Only the fixed answer is stored. */
export function WhyNot({ cheapest }: { cheapest?: Package }) {
  const { finished, two, version, pkg, setPkg } = useChoice();
  const [why, setWhy] = useState<Reason | null>(null);
  if (!finished) return null;

  const link = "mt-3 inline-flex min-h-11 items-center rounded-full border-2 border-ink bg-white px-5 font-semibold text-ink hover:bg-ink hover:text-white";
  return (
    <section className="mt-5 animate-rise rounded-3xl border border-line bg-white p-5" aria-live="polite">
      {!why ? (
        <>
          <h2 className="font-display text-lg font-bold">Još razmišljaš? Što te koči?</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {REASONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setWhy(r.id);
                  track("preview_why", { odgovor: r.id });
                }}
                className="min-h-12 rounded-2xl border-2 border-line px-3 text-sm font-semibold hover:border-ink/40"
              >
                {r.label}
              </button>
            ))}
          </div>
        </>
      ) : why === "glas" && two ? (
        <>
          <p>Poslušaj i verziju {version === "a" ? "2" : "1"}: isti tekst, a zvuči potpuno drugačije.</p>
          <a href="#slusaj" className={link}>
            Natrag na player
          </a>
        </>
      ) : why === "cijena" && cheapest && cheapest.id !== pkg ? (
        <>
          <p>
            Najpovoljnija je <b>{cheapest.name}</b> za {formatPrice(cheapest.price)}. {cheapest.includes[0]}.
          </p>
          <a href="#paketi" onClick={() => setPkg(cheapest.id)} className={link}>
            Odaberi je
          </a>
        </>
      ) : why === "gledam" ? (
        <p>U redu, bez žurbe. Link na ovu stranicu čeka te i na e-mailu.</p>
      ) : (
        <p>Hvala ti na iskrenosti, to nam pomaže da iduće pjesme budu bolje.</p>
      )}
    </section>
  );
}
