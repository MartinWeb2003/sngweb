"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { formatPrice, siteConfig } from "@/config/site";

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

/**
 * Closing call to action, staged like a film ending: letterbox bars close in, the headline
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

  const on = (cls: string) => (shown ? cls : "opacity-0");
  let word = 0;

  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-night text-white">
      {/* Letterbox bars */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 z-20 h-10 origin-top bg-black sm:h-16 ${shown ? "animate-letterbox" : "scale-y-0"}`}
      />
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 z-20 h-10 origin-bottom bg-black sm:h-16 ${shown ? "animate-letterbox" : "scale-y-0"}`}
      />
      {/* Film grain */}
      <div aria-hidden="true" className="film-grain pointer-events-none absolute -inset-1/2 z-10 opacity-[0.08]" />

      <div className="relative z-0 mx-auto max-w-6xl px-4 pb-40 pt-28 text-center sm:px-6 md:pb-48 md:pt-36">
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
          Upiši ime i par riječi o njima, ostalo je na nama. Od {formatPrice(siteConfig.pricing.baseSong)}, uz hitnu izradu
          gotovo {siteConfig.delivery.express}.
        </p>

        <div className={`mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row ${on("animate-rise")}`} style={{ animationDelay: "1500ms" }}>
          <a
            href="#narudzba-forma"
            className="group inline-flex min-h-14 animate-glow items-center justify-center gap-2 rounded-full bg-coral px-8 text-lg font-semibold text-white hover:bg-coral-dark"
          >
            Složi svoju pjesmu
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </a>
          <a
            href={`mailto:${siteConfig.ownerEmail}`}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border-2 border-white/20 px-8 text-lg font-semibold hover:border-white/50"
          >
            <Mail className="size-5" /> Imaš pitanje? Piši nam
          </a>
        </div>
      </div>

      {/* Equalizer along the bottom, just above the lower letterbox bar */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-10 z-0 flex h-24 items-end gap-[3px] px-2 sm:bottom-16 sm:h-32 ${on("animate-rise")}`}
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
