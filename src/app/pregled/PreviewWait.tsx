"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { siteConfig } from "@/config/site";

type Stage = "tekst" | "glazba" | "gotovo" | "rucno" | "none";

const MESSAGES: Record<"tekst" | "glazba", (name: string) => string[]> = {
  tekst: (n) => [`Pišemo tekst s imenom ${n}…`, `Tražimo rimu za ${n}…`, "Ubacujemo vaše fore…", "Slažemo refren…"],
  glazba: () => ["Slažemo melodiju…", "Biramo instrumente…", "AI slaže vokal za refren…", "Dodajemo završni sjaj…", "Još par sekundi…"],
};

/** Rough stage lengths in seconds, only for the progress fill (it never reaches 100 % before the song is there). */
const EXPECT = { tekst: 35, glazba: 45 };

/**
 * Waiting screen on /pregled while the preview is made: polls /api/pjesma/status (which also moves the job on)
 * and reloads the page when the preview is ready. Progress is the stage plus a smooth fill within it.
 */
export function PreviewWait({ id, t, name, initial }: { id: string; t: string; name: string; initial: Stage }) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>(initial);
  const [elapsed, setElapsed] = useState(0);
  const [msg, setMsg] = useState(0);
  const stageStart = useRef(0);
  const stageRef = useRef<Stage>(initial);

  useEffect(() => {
    let stop = false;
    stageStart.current = Date.now();
    const poll = async () => {
      try {
        const r = await fetch(`/api/pjesma/status?id=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}`, { cache: "no-store" });
        if (stop) return;
        if (!r.ok && r.status !== 403 && r.status !== 404) throw new Error(String(r.status)); // server hiccup: try again
        const d = (await r.json()) as { paid?: boolean; preview?: { stage: Stage } };
        if (d.paid) return router.refresh();
        const s = d.preview?.stage ?? "none";
        if (stageRef.current !== s) {
          stageRef.current = s;
          stageStart.current = Date.now();
          setStage(s);
          setMsg(0);
        }
        if (s === "gotovo") return router.refresh();
        if (s === "rucno" || s === "none") return;
      } catch {
        /* try again */
      }
      if (!stop) window.setTimeout(poll, 3000);
    };
    const first = window.setTimeout(poll, 1500);
    const tick = window.setInterval(() => setElapsed((Date.now() - stageStart.current) / 1000), 250);
    const rot = window.setInterval(() => setMsg((m) => m + 1), 4500);
    return () => {
      stop = true;
      window.clearTimeout(first);
      window.clearInterval(tick);
      window.clearInterval(rot);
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
  const r = 52;
  const c = 2 * Math.PI * r;

  return (
    <div className="flex flex-col items-center py-4 text-center">
      <div className="relative size-40">
        <svg viewBox="0 0 120 120" className="size-40 -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="8" className="stroke-cream-2" />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className="stroke-coral transition-[stroke-dashoffset] duration-300"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct / 100)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-4xl font-extrabold">{pct}%</span>
      </div>
      <p key={`${s}-${msg}`} className="mt-5 min-h-7 animate-rise text-lg font-semibold" aria-live="polite">
        {list[msg % list.length]}
      </p>
      <p className="mt-1 text-sm text-ink-soft">Obično traje {siteConfig.preview.eta.replace(/^za /, "")}.</p>
      <p className="mt-5 flex items-start gap-2 rounded-2xl bg-cream px-4 py-3 text-left text-sm text-ink-soft">
        <Mail className="mt-0.5 size-4 shrink-0 text-coral" />
        Možeš zatvoriti stranicu: čim pregled bude gotov, poslat ćemo ti ga i na e-mail.
      </p>
    </div>
  );
}
