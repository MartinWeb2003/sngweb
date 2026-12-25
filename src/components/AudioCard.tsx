"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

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

export interface AudioHandle {
  /** Loads another song and plays it. Call it straight from a tap, or phones block the sound. */
  switchTo(src: string): void;
}

/**
 * Dark "now playing" card: a record with the name, a seekable waveform that fills as the song plays and a big play
 * button. Used for the preview, the finished song and the gift page.
 */
export function AudioCard({
  ref,
  src,
  seed,
  cover,
  kicker,
  title,
  sub,
  top,
  playLabel = "Pusti pjesmu",
  onPlay,
  onEnd,
}: {
  ref?: Ref<AudioHandle>;
  src: string;
  /** Shape of the waveform. */
  seed: string;
  /** Text on the record. */
  cover: string;
  kicker: string;
  title: string;
  sub?: string;
  /** Above the player, inside the card (the version tabs). */
  top?: ReactNode;
  playLabel?: string;
  /** First tap on play. */
  onPlay?: () => void;
  onEnd?: () => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  // Later songs are set on the element itself: React setting `src` again would stop the playback.
  const [first] = useState(src);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const bars = shape(seed);
  const pct = dur ? time / dur : 0;

  const begin = () => {
    const a = audio.current;
    if (!a) return;
    if (!started) {
      setStarted(true);
      onPlay?.();
    }
    setEnded(false);
    setFailed(false);
    a.play().catch((e: unknown) => {
      // AbortError: another song was picked meanwhile.
      if (!(e instanceof DOMException && e.name === "AbortError")) setFailed(true);
    });
  };

  useImperativeHandle(ref, () => ({
    switchTo(next: string) {
      const a = audio.current;
      if (!a) return;
      a.src = next;
      setTime(0);
      setDur(0);
      begin();
    },
  }));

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

  // The length can be known before React attaches its handlers.
  useEffect(() => {
    const a = audio.current;
    if (a?.duration) setDur(a.duration);
  }, []);

  const seek = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = audio.current;
    if (!a || !dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur;
    setTime(a.currentTime);
  };

  return (
    <div className="overflow-hidden rounded-2xl bg-night text-white">
      <audio
        ref={audio}
        src={first}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onDurationChange={(e) => setDur(e.currentTarget.duration)}
        onEnded={() => {
          setEnded(true);
          onEnd?.();
        }}
      />
      {top}
      <div className="flex items-center gap-4 p-4 sm:p-5">
        {/* Cover: a record with the name, spinning while it plays */}
        <div
          className={`relative flex size-20 shrink-0 items-center justify-center rounded-full bg-[repeating-radial-gradient(circle,#2b2433_0,#2b2433_2px,#1f1927_3px,#1f1927_5px)] ring-2 ring-white/10 sm:size-24 ${
            playing ? "animate-spin-slow" : ""
          }`}
          aria-hidden="true"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-coral px-1 text-center font-display text-[11px] font-extrabold leading-none sm:size-12 sm:text-xs">
            {cover.slice(0, 10)}
          </span>
        </div>
        <div className="min-w-0 flex-1 text-left">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber">{kicker}</p>
          <p className="line-clamp-2 font-display text-xl font-extrabold leading-tight text-balance sm:text-2xl">{title}</p>
          {sub && <p className="truncate text-sm text-white/70">{sub}</p>}
        </div>
      </div>

      <div className="px-4 pb-5 sm:px-5">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Pozicija u pjesmi"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur) || 0}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${fmt(time)} od ${fmt(dur)}`}
          onPointerDown={seek}
          onKeyDown={(e) => {
            const a = audio.current;
            if (!a) return;
            if (e.key === "ArrowRight") a.currentTime = Math.min(dur, a.currentTime + 5);
            if (e.key === "ArrowLeft") a.currentTime = Math.max(0, a.currentTime - 5);
          }}
          className="flex h-14 cursor-pointer touch-none items-center gap-[3px]"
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
        <div className="mt-1 flex justify-between font-mono text-xs text-white/70 tabular-nums">
          <span>{fmt(time)}</span>
          <span>{fmt(dur)}</span>
        </div>

        <button
          type="button"
          onClick={() => (audio.current?.paused ? begin() : audio.current?.pause())}
          className={`mx-auto mt-2 flex min-h-14 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-coral px-6 text-lg font-bold hover:bg-coral-dark ${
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
              <Play className="size-5" fill="currentColor" /> {started ? "Nastavi" : playLabel}
            </>
          )}
        </button>
        {failed && (
          <p role="alert" className="mt-3 text-center text-sm text-amber">
            Pjesma se nije učitala. Provjeri vezu i dodirni još jednom.
          </p>
        )}
      </div>
    </div>
  );
}
