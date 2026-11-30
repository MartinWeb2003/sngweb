"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { sampleFilters, siteConfig } from "@/config/site";
import { preselect } from "@/lib/preselect";
import type { SampleItem } from "@/types/order";

type FilterId = (typeof sampleFilters)[number]["id"];

interface Props {
  title?: string;
  intro?: string;
  initialFilter?: FilterId;
}

export function SampleShowcase({
  title = "Poslušaj kako zvuči tvoja pjesma",
  intro = "Prave pjesme s imenima, mjestima i internim forama. Klikni na primjer i pusti ga uz zvuk.",
  initialFilter = "sve",
}: Props) {
  const [filter, setFilter] = useState<FilterId>(initialFilter);
  const [active, setActive] = useState<string | null>(null);
  const samples: readonly SampleItem[] = siteConfig.samples;
  // At most three examples per tab.
  const visible = (filter === "sve" ? samples : samples.filter((s) => s.category === filter)).slice(0, 3);

  return (
    <section id="primjeri" className="relative overflow-hidden bg-night py-20 text-white md:py-28">
      <div aria-hidden="true" className="notes-drift pointer-events-none absolute inset-0 opacity-[0.035]" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{title}</h2>
          <p className="mt-3 text-lg text-white/70">{intro}</p>
        </div>

        <div className="-mx-4 mt-8 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" role="tablist" aria-label="Filtriraj primjere">
          <div className="flex w-max gap-2">
            {sampleFilters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`min-h-11 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
                  filter === f.id ? "bg-amber text-ink" : "bg-white/8 text-white/80 hover:bg-white/15"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-night-2 p-8 text-white/70">
            Primjeri za ovu kategoriju stižu uskoro. Do tad, poslušaj ostale ili nam opiši svoju ideju u narudžbi.
          </p>
        ) : (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((s) => (
              <li key={s.id} className="flex flex-col rounded-3xl bg-night-2 p-4 ring-1 ring-white/5 animate-rise">
                {s.type === "video" ? (
                  <VideoPlayer sample={s} playing={active === s.id} onPlay={() => setActive(s.id)} />
                ) : (
                  <AudioPlayer sample={s} playing={active === s.id} onPlay={() => setActive(s.id)} onPause={() => setActive(null)} />
                )}
                <div className="mt-4 flex flex-1 flex-col px-1">
                  <h3 className="font-display text-lg font-bold">{s.title}</h3>
                  <p className="text-sm text-white/60">{s.subtitle}</p>
                  <blockquote className="mt-3 border-l-2 border-amber/60 pl-3 text-sm italic leading-relaxed text-white/80">
                    {s.lyrics.map((l) => (
                      <span key={l} className="block">
                        „{l}”
                      </span>
                    ))}
                  </blockquote>
                  <button
                    type="button"
                    onClick={() => preselect(s.preset)}
                    className="group mt-auto inline-flex min-h-11 items-center gap-1.5 self-start pt-4 text-sm font-semibold text-amber hover:text-white"
                  >
                    Naruči sličan stil <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function VideoPlayer({ sample, playing, onPlay }: { sample: SampleItem; playing: boolean; onPlay: () => void }) {
  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[15rem] overflow-hidden rounded-[1.6rem] border-[6px] border-black bg-black shadow-xl">
      {playing ? (
        // Mounted only after the click, so no video bytes are fetched on page load.
        <video
          src={sample.src}
          poster={sample.poster}
          className="size-full object-cover"
          controls
          autoPlay
          playsInline
          preload="none"
        />
      ) : (
        <button type="button" onClick={onPlay} className="group absolute inset-0" aria-label={`Pusti primjer: ${sample.title}`}>
          {sample.poster && (
            <Image src={sample.poster} alt="" fill sizes="240px" className="object-cover opacity-90 transition group-hover:opacity-100" />
          )}
          <span className="absolute inset-0 bg-black/20 transition group-hover:bg-black/10" />
          <span className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-coral text-white shadow-xl transition group-hover:scale-105">
            <Play className="ml-1 size-7 fill-current" />
          </span>
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
            <Play className="size-3 fill-current" aria-hidden="true" /> Poslušaj primjer · {sample.duration}
          </span>
        </button>
      )}
    </div>
  );
}

// Deterministic pseudo-waveform so server and client render the same bars.
const BARS = Array.from({ length: 42 }, (_, i) =>
  Math.round(25 + 75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))),
);

function AudioPlayer({
  sample,
  playing,
  onPlay,
  onPause,
}: {
  sample: SampleItem;
  playing: boolean;
  onPlay: () => void;
  onPause: () => void;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);

  // Another sample started → stop this one.
  useEffect(() => {
    if (!playing) ref.current?.pause();
  }, [playing]);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      onPlay();
      void a.play();
    } else {
      a.pause();
      onPause();
    }
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = ref.current;
    if (!a || !a.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
  };

  return (
    <div className="flex aspect-[9/16] w-full max-w-[15rem] flex-col items-center justify-center gap-6 self-center rounded-[1.6rem] bg-coral/25 p-5">
      <audio
        ref={ref}
        src={sample.src}
        preload="none"
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        onEnded={() => {
          setProgress(0);
          onPause();
        }}
      />
      <span className="rounded-full bg-black/30 px-3 py-1 text-xs font-semibold">MP3 · {sample.duration}</span>
      <div
        className="flex h-24 w-full cursor-pointer items-center gap-[3px]"
        onClick={seek}
        role="presentation"
        aria-hidden="true"
      >
        {BARS.map((h, i) => (
          <span
            key={i}
            className={`flex-1 rounded-full transition-colors ${i / BARS.length < progress ? "bg-amber" : "bg-white/35"}`}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pauziraj: ${sample.title}` : `Pusti primjer: ${sample.title}`}
        className="flex size-16 items-center justify-center rounded-full bg-coral text-white shadow-xl hover:scale-105"
      >
        {playing ? <Pause className="size-7 fill-current" /> : <Play className="ml-1 size-7 fill-current" />}
      </button>
    </div>
  );
}
