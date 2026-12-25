import type { ReactNode } from "react";
import { ArrowRight, Check, LayoutGrid } from "lucide-react";
import { showPrices, siteConfig } from "@/config/site";
import { HeroVisual } from "./HeroVisual";
import { FromPrice } from "./Price";
import { SaleCard } from "./SaleCard";
import { FreePreviewCard } from "./FreePreviewCard";

interface HeroProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  poster?: string;
  posterAlt?: string;
  bubbles?: [string, string];
  /** Demo video played in the phone after a tap. */
  video?: string;
  /** Very large type for short headlines (homepage); landing pages with long SEO headlines turn it off. */
  bigTitle?: boolean;
}

export function Hero({
  title = (
    <>
      <span className="block animate-title-in">Pokloni</span>
      <span className="block animate-title-in text-coral [animation-delay:350ms]">pjesmu.</span>
    </>
  ),
  subtitle = (
    <>
      Za rođendan, godišnjicu ili samo zato: napisanu za njih, s njihovim imenom i vašim internim forama. Prvo je{" "}
      <b className="text-ink">poslušaj besplatno</b>, platiš tek ako ti se svidi.
      {showPrices() && (
        <>
          {" "}Već od{" "}
          <b className="text-ink">
            <FromPrice />
          </b>
          .
        </>
      )}
    </>
  ),
  poster = "/samples/hero-ivan.webp",
  posterAlt = "Primjer animirane video čestitke: obiteljski chat s tekstom rođendanske pjesme za Ivana",
  bubbles = ["Ivane, Ivane, sretan ti rođendan!", "Sto godina živio!"],
  video = "/samples/rodendan-ivan.mp4",
  bigTitle = true,
}: HeroProps) {
  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-6 sm:px-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:pb-28 md:pt-14">
        <div>
          <h1
            className={`font-display font-extrabold tracking-tight text-balance ${
              bigTitle
                ? "text-[clamp(4.5rem,12vw,10rem)] leading-[0.86] tracking-[-0.045em]"
                : "animate-rise text-4xl leading-[1.08] sm:text-5xl lg:text-6xl"
            }`}
          >
            {title}
          </h1>
          <p className="mt-5 max-w-xl animate-rise md:mt-8 text-lg [animation-delay:150ms] leading-relaxed text-ink-soft text-pretty">{subtitle}</p>

          {showPrices() ? (
            <SaleCard className="mt-8 animate-rise [animation-delay:250ms]" />
          ) : (
            // On phones the form follows right below and says the same.
            <FreePreviewCard className="mt-8 hidden animate-rise [animation-delay:250ms] md:block" />
          )}

          <div className="mt-6 flex animate-rise flex-col md:mt-8 gap-3 [animation-delay:300ms] sm:flex-row">
            <a
              href="#narudzba-forma"
              className="group inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-coral px-7 text-base font-semibold text-white shadow-[0_8px_24px_-8px_var(--color-coral)] hover:bg-coral-dark"
            >
              {siteConfig.preview.enabled ? "Poslušaj svoju pjesmu besplatno" : "Složi svoju pjesmu"}
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href="#ponuda"
              className="hidden min-h-13 items-center justify-center gap-2 rounded-full border-2 border-ink/10 sm:inline-flex bg-white/70 px-7 text-base font-semibold hover:border-ink/25"
            >
              <LayoutGrid className="size-4" /> Pogledaj ponudu
            </a>
          </div>

          <ul className="mt-5 flex animate-rise flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-soft [animation-delay:350ms]">
            {[
              ...(siteConfig.preview.enabled ? ["Besplatan pregled, bez kartice"] : []),
              siteConfig.guarantee.short,
              `Pjesma + video ${siteConfig.delivery.express}`,
            ].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check className="size-4 text-emerald-600" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <HeroVisual poster={poster} posterAlt={posterAlt} bubbles={bubbles} video={video} />
      </div>
    </section>
  );
}
