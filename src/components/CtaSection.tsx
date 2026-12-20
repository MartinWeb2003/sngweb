"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { siteConfig, showPrices } from "@/config/site";
import { FromPrice } from "./Price";

const lines: { text: string; accent?: boolean }[][] = [
  [{ text: "Jedna" }, { text: "pjesma." }],
  [{ text: "Samo" }, { text: "za" }, { text: "njih.", accent: true }],
];

// Deterministic equalizer: heights and timings must match on server and client.
const BARS = Array.from({ length: 56 }, (_, i) => ({
  h: Math.round(20 + 80 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.27))),
  dur: (0.8 + ((i * 37) % 9) / 10).toFixed(1),
  delay: (((i * 53) % 17) / 10).toFixed(1),
  accent: i % 7 === 3,
}));

/** Last entrance (the button) starts at 1500 ms and runs 450 ms. */
const RELEASE_MS = 2000;

/**
 * Closing call to action, staged like a film ending: the headline
 * resolves word by word out of a blur, film grain flickers and an equalizer pulses along the bottom.
 * Everything starts when the section scrolls into view.
 */
export function CtaSection() {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Until the entrance has played, the page stops at the bottom of this section, so the footer
  // can't be reached mid-animation. Released when the button has risen in.
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let held = true;
    const limit = () => el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
    const onScroll = () => {
      if (held && window.scrollY > limit() + 1) window.scrollTo({ top: limit(), behavior: "instant" });
    };
    const onWheel = (e: WheelEvent) => {
      if (held && e.deltaY > 0 && window.scrollY >= limit() - 1) e.preventDefault();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    const release = () => {
      held = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
    };
    const timer = shown ? window.setTimeout(release, RELEASE_MS) : 0;
    return () => {
      window.clearTimeout(timer);
      release();
    };
  }, [shown]);

  const on = (cls: string) => (shown ? cls : "opacity-0");
  let word = 0;

  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-night text-white">
      {/* Film grain */}
      <div aria-hidden="true" className="film-grain pointer-events-none absolute -inset-1/2 z-10 opacity-[0.08]" />

      <div className="relative z-0 mx-auto flex min-h-[100svh] max-w-6xl flex-col items-center justify-center px-4 pb-36 pt-20 text-center sm:px-6 md:pb-44">
        <h2 className="font-display text-6xl font-extrabold leading-[0.95] tracking-tight sm:text-8xl lg:text-9xl">
          {lines.map((line, li) => (
            <span key={li} className="block">
              {line.map((w) => {
                const delay = 350 + word++ * 160;
                return (
                  <span
                    key={w.text}
                    className={`mx-[0.12em] inline-block ${w.accent ? "text-coral" : ""} ${on("animate-blur-in")}`}
                    style={{ animationDelay: `${delay}ms` }}
                  >
                    {w.text}
                  </span>
                );
              })}
            </span>
          ))}
        </h2>

        <p
          className={`mx-auto mt-8 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl ${on("animate-rise")}`}
          style={{ animationDelay: "1250ms" }}
        >
          Odgovori na par pitanja, ostalo je na nama.{" "}
          {siteConfig.preview.enabled ? `Prvih ${siteConfig.preview.seconds} sekundi čuješ besplatno, a platiš tek ako ti se svidi. ` : ""}
          {showPrices() && <>Od <FromPrice />.</>}
        </p>

        <div className={`mt-10 flex justify-center ${on("animate-rise")}`} style={{ animationDelay: "1500ms" }}>
          <a
            href="#narudzba-forma"
            className="group inline-flex min-h-14 animate-glow items-center justify-center gap-2 rounded-full bg-coral px-8 text-lg font-semibold text-white hover:bg-coral-dark"
          >
            {siteConfig.preview.enabled ? "Poslušaj svoju pjesmu besplatno" : "Složi svoju pjesmu"}
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </a>
        </div>
      </div>

      {/* Equalizer along the bottom edge */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 z-0 flex h-28 items-end gap-[3px] px-2 sm:h-36 ${on("animate-rise")}`}
        style={{ animationDelay: "900ms" }}
      >
        {BARS.map((b, i) => (
          <span
            key={i}
            className={`flex-1 origin-bottom animate-wave rounded-t-sm ${b.accent ? "bg-coral/70" : "bg-white/12"}`}
            style={{ height: `${b.h}%`, animationDuration: `${b.dur}s`, animationDelay: `-${b.delay}s` }}
          />
        ))}
      </div>
    </section>
  );
}
