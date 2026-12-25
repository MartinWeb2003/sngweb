"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ExternalLink, FileText, Gift, Music2, Send } from "lucide-react";
import { AudioCard } from "@/components/AudioCard";
import { track } from "@/lib/analytics";

interface Props {
  id: string;
  t: string;
  name: string;
  /** "za Ljerku" */
  who: string;
  title?: string;
  /** Stored song, when it is already done. */
  url?: string;
  giftUrl: string;
  gift: { from?: string; message?: string };
  limits: { from: number; message: number };
  pdfUrl?: string;
  /** "Video stiže isti dan" for packages with a video. */
  videoNote?: string;
}

/** The finished song on the thank-you page: waits for it, plays it, and sets up the page to send as a gift. */
export function SongPanel({ id, t, name, who, title, url: ready, giftUrl, gift, limits, pdfUrl, videoNote }: Props) {
  const [url, setUrl] = useState(ready ?? "");
  const [failed, setFailed] = useState(false);
  const [sec, setSec] = useState(0);

  useEffect(() => {
    if (url || failed) return;
    let stop = false;
    let timer = 0;
    const poll = async () => {
      try {
        const r = await fetch(`/api/pjesma/status?id=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}`, { cache: "no-store" });
        const d = (await r.json()) as { song?: { stage: string; url?: string } };
        if (stop) return;
        if (d.song?.stage === "gotovo" && d.song.url) {
          document.title = "🎵 Tvoja pjesma je gotova!";
          return setUrl(d.song.url);
        }
        if (d.song?.stage === "failed") return setFailed(true);
      } catch {
        /* try again */
      }
      if (!stop) timer = window.setTimeout(poll, 4000);
    };
    timer = window.setTimeout(poll, 1500);
    const clock = window.setInterval(() => setSec((s) => s + 1), 1000);
    return () => {
      stop = true;
      window.clearTimeout(timer);
      window.clearInterval(clock);
    };
  }, [id, t, url, failed]);

  if (failed) {
    return (
      <p className="mt-6 rounded-2xl bg-amber-soft p-5 text-left leading-relaxed">
        <b className="block">Ovu pjesmu dovršavamo ručno.</b>
        Stiže na tvoj e-mail čim bude gotova. Ne trebaš ništa raditi.
      </p>
    );
  }
  if (!url) {
    const pct = Math.min(96, Math.round(100 * (1 - Math.exp(-sec / 45))));
    return (
      <div className="mt-6 rounded-3xl border border-line bg-white p-6 text-center" aria-live="polite">
        <Music2 className="mx-auto size-8 text-coral" aria-hidden="true" />
        <p className="mt-2 font-display text-xl font-bold">Dovršavamo cijelu pjesmu…</p>
        <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-cream-2" aria-hidden="true">
          <div className="h-full rounded-full bg-coral transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-4 text-ink-soft">
          {sec < 150 ? "Obično traje minutu-dvije. Ostani ovdje, pojavit će se na ovoj stranici." : "Traje malo dulje nego inače. Pjesma stiže i na tvoj e-mail."}
        </p>
      </div>
    );
  }

  const file = `Pjesma ${who}`.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Pjesma";
  const secondary = "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-2 border-ink/15 bg-white px-4 text-sm font-semibold hover:border-ink/40";
  return (
    <div className="mt-6 text-left">
      <AudioCard src={url} seed={name + (title ?? "")} cover={name} kicker="Cijela pjesma" title={title ? `„${title}“` : `Pjesma ${who}`} sub={title ? who : undefined} />
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`${url}${url.includes("?") ? "&" : "?"}download=${encodeURIComponent(`${file}.mp3`)}`} className={secondary}>
          <Download className="size-4" aria-hidden="true" /> Preuzmi MP3
        </a>
        {pdfUrl && (
          <a href={pdfUrl} target="_blank" rel="noopener" className={secondary}>
            <FileText className="size-4" aria-hidden="true" /> Tekst za ispis
          </a>
        )}
      </div>
      {videoNote && <p className="mt-3 rounded-2xl bg-cream-2 px-4 py-3 text-sm">{videoNote}</p>}
      <GiftSetup id={id} t={t} who={who} giftUrl={giftUrl} gift={gift} limits={limits} />
    </div>
  );
}

function GiftSetup({ id, t, who, giftUrl, gift, limits }: Pick<Props, "id" | "t" | "who" | "giftUrl" | "gift" | "limits">) {
  const [from, setFrom] = useState(gift.from ?? "");
  const [message, setMessage] = useState(gift.message ?? "");
  const [state, setState] = useState<"" | "saving" | "saved" | "error">("");
  const [copied, setCopied] = useState(false);
  const saved = useRef(JSON.stringify([gift.from ?? "", gift.message ?? ""]));

  const save = async () => {
    const now = JSON.stringify([from, message]);
    if (now === saved.current) return;
    setState("saving");
    try {
      const r = await fetch("/api/pjesma/poklon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, t, from, message }),
        keepalive: true, // still arrives when WhatsApp opens in the same moment
      });
      if (!r.ok) throw new Error();
      saved.current = now;
      setState("saved");
    } catch {
      setState("error");
    }
  };
  const share = (kako: string) => {
    void save();
    track("gift_share", { kako });
  };
  const text = `Imam nešto za tebe 🎵 ${giftUrl}`;
  const field = "mt-1 w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-base focus:border-coral focus:outline-none";
  const btn = "inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full px-5 font-semibold";

  return (
    <section className="mt-6 rounded-3xl bg-white p-5 ring-2 ring-coral sm:p-6">
      <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold">
        <Gift className="size-6 text-coral" aria-hidden="true" /> Pošalji je kao poklon
      </h2>
      <p className="mt-1 text-ink-soft">Posebna stranica s pjesmom {who}, tekstom i tvojom porukom. Pošalješ samo link.</p>
      <label className="mt-4 block text-sm font-semibold">
        Od koga je? <span className="font-normal text-ink-soft">(neobavezno)</span>
        <input value={from} maxLength={limits.from} onChange={(e) => setFrom(e.target.value)} onBlur={save} placeholder="npr. Ana i djeca" className={field} />
      </label>
      <label className="mt-3 block text-sm font-semibold">
        Tvoja poruka <span className="font-normal text-ink-soft">(neobavezno)</span>
        <textarea value={message} maxLength={limits.message} rows={3} onChange={(e) => setMessage(e.target.value)} onBlur={save} placeholder="npr. Sretan ti rođendan! Pojačaj zvuk." className={field} />
      </label>
      <p className="mt-1 min-h-5 text-sm text-ink-soft" role="status">
        {state === "saving" ? "Spremam…" : state === "saved" ? "Poruka je spremljena." : state === "error" ? "Poruka se nije spremila. Pokušaj ponovno." : ""}
      </p>
      <div className="mt-2 grid gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener" onClick={() => share("whatsapp")} className={`${btn} bg-coral text-white hover:bg-coral-dark`}>
          <Send className="size-5" aria-hidden="true" /> Pošalji na WhatsApp
        </a>
        <a href={`viber://forward?text=${encodeURIComponent(text)}`} onClick={() => share("viber")} className={`${btn} border-2 border-ink bg-white hover:bg-cream`}>
          <Send className="size-5" aria-hidden="true" /> Pošalji na Viber
        </a>
        <button
          type="button"
          onClick={async () => {
            share("link");
            try {
              await navigator.clipboard.writeText(giftUrl);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2500);
            } catch {
              window.prompt("Kopiraj link:", giftUrl);
            }
          }}
          className={`${btn} border-2 border-ink bg-white hover:bg-cream`}
        >
          {copied ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />} {copied ? "Kopirano" : "Kopiraj link"}
        </button>
        <a href={giftUrl} target="_blank" rel="noopener" onClick={() => void save()} className="inline-flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold underline underline-offset-4">
          Pogledaj kako izgleda <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
