"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, Pause, Play, RotateCcw } from "lucide-react";
import { track } from "@/lib/analytics";

const BARS = 40;
const fmt = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

/** Deterministic bar heights from the name, so every song gets its own waveform shape without decoding audio. */
function shape(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Array.from({ length: BARS }, (_, i) => {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const r = ((h >>> 0) % 1000) / 1000;
    const env = 0.55 + 0.45 * Math.sin((i / BARS) * Math.PI); // fuller in the middle
    return Math.round((0.25 + 0.75 * r * env) * 100);
  });
}

/**
 * The preview player on /pregled: a dark "now playing" card with a big play button, a seekable waveform that fills
 * as the song plays, the name as the cover, and a nudge to the packages when the preview ends.
 */
export function PreviewPlayer({ src, name, title, occasion }: { src: string; name: string; title?: string; occasion?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(false);
  const bars = shape(name + (title ?? ""));
  const pct = dur ? time / dur : 0;

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const on = () => setPlaying(!a.paused);
    const t = () => setTime(a.currentTime);
    const d = () => setDur(a.duration);
    const e = () => {
      setEnded(true);
      track("preview_end");
    };
    a.addEventListener("play", on);
    a.addEventListener("pause", on);
    a.addEventListener("timeupdate", t);
    a.addEventListener("loadedmetadata", d);
    a.addEventListener("durationchange", d);
    a.addEventListener("ended", e);
    return () => {
      a.removeEventListener("play", on);
      a.removeEventListener("pause", on);
      a.removeEventListener("timeupdate", t);
      a.removeEventListener("loadedmetadata", d);
      a.removeEventListener("durationchange", d);
      a.removeEventListener("ended", e);
    };
  }, []);

  // Smooth progress while playing (timeupdate fires only ~4 times a second).
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const loop = () => {
      if (audio.current) setTime(audio.current.currentTime);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      if (!started) {
        setStarted(true);
        track("preview_play");
      }
      setEnded(false);
      void a.play();
    } else a.pause();
  };

  const seek = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = audio.current;
    if (!a || !dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur;
    setTime(a.currentTime);
  };

  return (
    <div className="overflow-hidden rounded-2xl bg-night text-white">
      <audio ref={audio} src={src} preload="metadata" controlsList="nodownload" />
      <div className="flex items-center gap-4 p-4 sm:p-5">
        {/* Cover: a record with the name, spinning while it plays */}
        <div
          className={`relative flex size-20 shrink-0 items-center justify-center rounded-full bg-[repeating-radial-gradient(circle,#2b2433_0,#2b2433_2px,#1f1927_3px,#1f1927_5px)] ring-2 ring-white/10 sm:size-24 ${
            playing ? "animate-spin-slow" : ""
          }`}
          aria-hidden="true"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-coral px-1 text-center font-display text-[11px] font-extrabold leading-none sm:size-12 sm:text-xs">
            {name.slice(0, 10)}
          </span>
        </div>
        <div className="min-w-0 flex-1 text-left">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber">{occasion ? `${occasion} · ` : ""}pregled</p>
          <p className="line-clamp-2 font-display text-xl font-extrabold leading-tight text-balance sm:text-2xl">{title ? `„${title}“` : `Pjesma za ${name}`}</p>
          <p className="truncate text-sm text-white/60">za {name}</p>
        </div>
      </div>

      <div className="px-4 pb-5 sm:px-5">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Pozicija u pjesmi"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(time)}
          onPointerDown={seek}
          onKeyDown={(e) => {
            const a = audio.current;
            if (!a) return;
            if (e.key === "ArrowRight") a.currentTime = Math.min(dur, a.currentTime + 5);
            if (e.key === "ArrowLeft") a.currentTime = Math.max(0, a.currentTime - 5);
          }}
          className="flex h-16 cursor-pointer touch-none items-center gap-[3px]"
        >
          {bars.map((h, i) => {
            const on = i / BARS < pct;
            return (
              <span
                key={i}
                className={`flex-1 rounded-full transition-colors ${on ? "bg-coral" : "bg-white/20"} ${playing && on && i / BARS > pct - 0.08 ? "animate-eq" : ""}`}
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>
        <div className="mt-1 flex justify-between font-mono text-xs text-white/50 tabular-nums">
          <span>{fmt(time)}</span>
          <span>{fmt(dur)}</span>
        </div>

        <button
          type="button"
          onClick={toggle}
          className={`mx-auto mt-3 flex min-h-14 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-coral px-6 text-lg font-bold hover:bg-coral-dark ${
            !playing && !started ? "animate-glow" : ""
          }`}
        >
          {playing ? (
            <>
              <Pause className="size-5" fill="currentColor" /> Pauza
            </>
          ) : ended ? (
            <>
              <RotateCcw className="size-5" /> Pusti ponovno
            </>
          ) : (
            <>
              <Play className="size-5" fill="currentColor" /> {started ? "Nastavi" : "Pusti pjesmu"}
            </>
          )}
        </button>

        {ended && (
          <a
            href="#paketi"
            className="mx-auto mt-3 flex w-full max-w-xs animate-rise items-center justify-center gap-1.5 text-sm font-semibold text-amber"
          >
            Sviđa ti se? Uzmi cijelu pjesmu <ArrowDown className="size-4" />
          </a>
        )}
      </div>
    </div>
  );
}
