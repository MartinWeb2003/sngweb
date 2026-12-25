"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Music2, Play } from "lucide-react";

interface Props {
  poster: string;
  posterAlt: string;
  bubbles: [string, string];
  /** Demo video for the phone. Mounted only after a tap (media never loads on first paint). */
  video?: string;
}

/**
 * Phone mockup + notification cards with layered parallax:
 * scroll moves each layer at its own speed, the pointer tilts them on desktop.
 * Layers read CSS variables (--sy scroll offset, --px/--py pointer offset) so React never re-renders.
 */
export function HeroVisual({ poster, posterAlt, bubbles, video }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let px = 0;
    let py = 0;
    // Offsets are measured from where the page was when the script started, so the layers rest exactly
    // where the entrance animation left them (JS can hydrate after the CSS animation has finished).
    const y0 = window.scrollY;
    const apply = () => {
      frame = 0;
      const sy = y0 - window.scrollY;
      el.style.setProperty("--sy", `${Math.max(-600, Math.min(600, sy))}`);
      el.style.setProperty("--px", `${px}`);
      el.style.setProperty("--py", `${py}`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
      schedule();
    };

    apply();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  // speed = share of the scroll offset applied to the layer; depth = pointer travel in px.
  const layer = (speed: number, depth: number, rotate: number) => ({
    // Short ease so the first pointer move glides instead of snapping.
    transition: "transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)",
    transform: `translate3d(calc(var(--px, 0) * ${depth}px), calc(var(--sy, 0) * ${speed}px + var(--py, 0) * ${depth}px), 0) rotate(${rotate}deg)`,
  });

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[14rem] sm:max-w-[19rem] [perspective:1000px]">
      <div className="will-change-transform" style={layer(-0.06, 14, 2)}>
        <div className="animate-phone-in rounded-[2.5rem] bg-ink p-2.5 shadow-[0_30px_60px_-20px_rgba(27,21,18,0.55)]">
          <div className="relative aspect-[9/16] overflow-hidden rounded-[2rem] bg-night">
            <Image src={poster} alt={posterAlt} fill priority sizes="300px" className="object-cover" />
            {video &&
              (playing ? (
                <video
                  src={video}
                  poster={poster}
                  autoPlay
                  controls
                  playsInline
                  className="absolute inset-0 size-full bg-night object-cover"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="group absolute inset-0 flex items-end justify-center pb-8"
                  aria-label="Pusti primjer pjesme s videom"
                >
                  <span className="inline-flex min-h-12 items-center gap-2 rounded-full bg-coral px-5 font-semibold text-white shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)] transition group-hover:bg-coral-dark">
                    <Play className="size-5 fill-current" aria-hidden="true" /> Poslušaj primjer
                  </span>
                </button>
              ))}
          </div>
        </div>
      </div>

      <Notification
        className={`-left-4 top-16 sm:-left-20 ${playing ? "pointer-events-none opacity-0" : ""}`}
        style={layer(-0.2, 34, -3)}
        enter="animate-notif-left [animation-delay:700ms]"
        app="WhatsApp"
        from="Obitelj"
        text={bubbles[0]}
      />
      <Notification
        className={`-right-4 bottom-28 sm:-right-16 ${playing ? "pointer-events-none opacity-0" : ""}`}
        style={layer(-0.3, 46, 3)}
        enter="animate-notif-right [animation-delay:1250ms]"
        app="Viber"
        from="Kum"
        text={bubbles[1]}
      />
    </div>
  );
}

function Notification(props: {
  className: string;
  style: React.CSSProperties;
  /** Entrance animation classes (runs once on load, inside the parallax layer). */
  enter: string;
  app: string;
  from: string;
  text: string;
}) {
  return (
    <div className={`absolute w-[14rem] transition-opacity will-change-transform ${props.className}`} style={props.style}>
      <div className={`flex gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-[0_16px_32px_-12px_rgba(27,21,18,0.35)] backdrop-blur ${props.enter}`}>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-coral text-white">
          <MessageCircle className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between text-[11px] text-ink-soft">
            <span className="font-semibold uppercase tracking-wide">{props.app}</span>
            <span>sada</span>
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-sm font-bold">
            {props.from}
            <Music2 className="size-3.5 text-coral" aria-hidden="true" />
          </span>
          <span className="block text-sm leading-snug text-ink">{props.text}</span>
        </span>
      </div>
    </div>
  );
}
