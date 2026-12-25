"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { saleOn, showPrices, siteConfig } from "@/config/site";
import { availablePackages } from "@/config/packages";
import { parts, useNow } from "@/lib/useNow";

/** The buyer's own pages and the gift page: nothing there should lead away. */
const HIDE = ["/admin", "/potvrda", "/pregled", "/hvala", "/poklon"];

/** "Samo pjesma", "Samo pjesma i Pjesma + video" */
const listed = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} i ${xs[xs.length - 1]}` : xs.join(""));

/** Thin top strip during the sale: which packages cost less and how long. After it their regular price is back. */
export function SaleBanner() {
  const pathname = usePathname();
  const now = useNow(30_000);
  const at = now ? new Date(now) : undefined;
  if (!saleOn(at) || HIDE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  const s = siteConfig.sale;
  const cheaper = availablePackages(at).filter((p) => p.was);
  if (!cheaper.length) return null;
  const t = now === null ? null : parts(new Date(s.endsAt).getTime() - now);

  return (
    <div className="relative z-50 bg-night text-white">
      <Link
        href={showPrices() ? "/#cijene" : "/#narudzba-forma"}
        className="group mx-auto flex min-h-11 max-w-6xl items-center justify-center gap-x-3 px-3 py-1.5 text-[13px] leading-tight sm:px-6 sm:text-sm"
      >
        <span>
          <b className="text-amber">{s.name}:</b> {listed(cheaper.map((p) => p.name))} po nižoj cijeni do {s.endsLabel}
        </span>
        {t && (
          <span className="shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2 py-1 font-semibold tabular-nums">
            {t.d > 0 ? `još ${t.d} d ${t.h} h` : `još ${t.h} h ${t.m} min`}
          </span>
        )}
        <ArrowRight className="hidden size-4 shrink-0 transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden="true" />
      </Link>
    </div>
  );
}
