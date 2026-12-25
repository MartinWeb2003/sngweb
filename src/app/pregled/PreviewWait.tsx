"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Music2, PenLine, Volume2 } from "lucide-react";
import { siteConfig } from "@/config/site";

type Stage = "tekst" | "glazba" | "gotovo" | "rucno" | "none";

interface Status {
  paid?: boolean;
  preview?: { stage: Stage; title?: string; lyrics?: string };
}

const MESSAGES: Record<"tekst" | "glazba", (name: string) => string[]> = {
  tekst: (n) => [`Pišemo tekst s imenom ${n}…`, `Tražimo rimu za ${n}…`, "Ubacujemo vaše fore…", "Slažemo refren…"],
  glazba: () => ["Slažemo melodiju…", "Biramo instrumente…", "Dodajemo vokal u refren…", "Spajamo glas i glazbu…", "Još malo…"],
};

/** Rough stage lengths in seconds, only for the progress fill (it never reaches 100 % before the song is there). */
const EXPECT = { tekst: 50, glazba: 30 };

const STEPS = [
  { key: "tekst", icon: PenLine, label: "Tekst" },
  { key: "glazba", icon: Music2, label: "Glazba" },
  { key: "gotovo", icon: Volume2, label: "Slušaš" },
] as const;

/**
 * Waiting screen on /pregled while the preview is made: polls /api/pjesma/status (which also moves the job on)
 * and reloads the page when the preview is ready. Built to keep the buyer on the page: live progress, the chorus
 * appearing line by line once it is written, and the tab title says when the song is ready.
 */
export function PreviewWait({ id, t, name, initial }: { id: string; t: string; name: string; initial: Stage }) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>(initial);
  const [elapsed, setElapsed] = useState(0);
  const [msg, setMsg] = useState(0);
  const [words, setWords] = useState<{ title?: string; lines: string[] }>({ lines: [] });
  const [shown, setShown] = useState(0);
  const stageStart = useRef(0);
  const stageRef = useRef<Stage>(initial);
  const gotWords = useRef(false);

  useEffect(() => {
    let stop = false;
    const title = document.title;
    stageStart.current = Date.now();
    const ready = () => {
      document.title = "🎵 Tvoja pjesma je gotova!";
      navigator.vibrate?.([120, 60, 120]);
      router.refresh();
    };
    const poll = async () => {
      try {
        const r = await fetch(`/api/pjesma/status?id=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}`, { cache: "no-store" });
        if (stop) return;
        if (!r.ok && r.status !== 403 && r.status !== 404) throw new Error(String(r.status)); // server hiccup: try again
        const d = (await r.json()) as Status;
        if (d.paid) return router.refresh();
        const p = d.preview;
        const s = p?.stage ?? "none";
        const lyrics = p?.lyrics;
        if (lyrics && !gotWords.current) {
          gotWords.current = true;
          setShown(0); // start the line-by-line reveal from the first line
          setWords({ title: p.title, lines: lyrics.split("\n").map((l) => l.trim()).filter(Boolean) });
        }
        if (stageRef.current !== s) {
          stageRef.current = s;
          stageStart.current = Date.now();
          setStage(s);
          setMsg(0);
        }
        if (s === "gotovo") return ready();
        if (s === "rucno" || s === "none") return;
      } catch {
        /* try again */
      }
      if (!stop) window.setTimeout(poll, 3000);
    };
    const first = window.setTimeout(poll, 1500);
    const tick = window.setInterval(() => setElapsed((Date.now() - stageStart.current) / 1000), 250);
    const rot = window.setInterval(() => setMsg((m) => m + 1), 4500);
    const reveal = window.setInterval(() => setShown((n) => n + 1), 1600);
    return () => {
      stop = true;
      document.title = title;
      window.clearTimeout(first);
      window.clearInterval(tick);
      window.clearInterval(rot);
      window.clearInterval(reveal);
    };
  }, [id, t, router]);

  if (stage === "rucno" || stage === "none") {
    return (
      <div className="rounded-2xl bg-amber-soft p-5 text-sm leading-relaxed">
        <b className="block text-base">Ovu pjesmu dovršavamo ručno.</b>
        Pregled stiže na tvoj e-mail {siteConfig.preview.manualEta} ({siteConfig.preview.hours}), a pojavit će se i na ovoj stranici.
      </div>
    );
  }

  const s = stage === "gotovo" ? "glazba" : stage;
  // Within-stage fill eases towards the end of its band: tekst 4 → 40 %, glazba 40 → 96 %.
  const [from, to] = s === "tekst" ? [4, 40] : [40, 96];
  const k = 1 - Math.exp(-elapsed / EXPECT[s]);
  const pct = stage === "gotovo" ? 100 : Math.round(from + (to - from) * k);
  const list = MESSAGES[s](name);
  const at = STEPS.findIndex((x) => x.key === stage);
  const count = words.lines.length;
  const visible = Math.min(count, shown + 1); // lines appear one by one

  return (
    <div className="py-2 text-center">
      {/* Equaliser: quiet while the words are written, full once the music is being made. */}
      <div className="mx-auto flex h-24 max-w-xs items-end justify-center gap-1.5" aria-hidden="true">
        {Array.from({ length: 13 }, (_, i) => (
          <span
            key={i}
            className={`w-2.5 origin-bottom animate-eq rounded-full ${s === "tekst" ? "bg-coral/35" : "bg-coral"}`}
            style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${((i * 0.13) % 1.1).toFixed(2)}s` }}
          />
        ))}
      </div>
      <p className="mt-3 font-display text-5xl font-extrabold tabular-nums">{pct}%</p>
      <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-full bg-cream-2">
        <div className="h-full rounded-full bg-coral transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      <p key={`${s}-${msg}`} className="mt-4 min-h-7 animate-rise text-lg font-semibold" aria-live="polite">
        {list[msg % list.length]}
      </p>

      <ol className="mx-auto mt-4 flex max-w-xs items-start justify-between text-xs font-semibold">
        {STEPS.map((x, i) => {
          const done = i < at;
          const now = i === at;
          return (
            <li key={x.key} className={`flex flex-1 flex-col items-center gap-1 ${done || now ? "text-ink" : "text-ink-soft/60"}`}>
              <span
                className={`flex size-9 items-center justify-center rounded-full ${
                  done ? "bg-coral text-white" : now ? "bg-coral/15 text-coral ring-2 ring-coral" : "bg-cream-2"
                }`}
              >
                {done ? <Check className="size-4" strokeWidth={3} /> : <x.icon className="size-4" />}
              </span>
              {x.label}
            </li>
          );
        })}
      </ol>

      {count > 0 && (
        <div className="mt-6 rounded-2xl bg-night px-5 py-5 text-left text-white">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber">Tekst je napisan</p>
          {words.title && <p className="mt-1 font-display text-xl font-extrabold">„{words.title}“</p>}
          <div className="mt-3 space-y-1 text-[17px] leading-snug">
            {words.lines.slice(0, visible).map((l, i) => (
              <p key={i} className="animate-rise">
                {l}
              </p>
            ))}
          </div>
          <p className="mt-4 text-sm text-white/60">Sad mu dodajemo glazbu i vokal. Za koji tren ga čuješ.</p>
        </div>
      )}

      <p className="mt-5 flex items-start gap-2 rounded-2xl bg-amber-soft px-4 py-3 text-left text-sm font-semibold">
        <Volume2 className="mt-0.5 size-4 shrink-0 text-coral" />
        Ostani ovdje i pojačaj zvuk: pjesma se pojavi na ovoj stranici {siteConfig.preview.eta}.
      </p>
    </div>
  );
}
