"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { AudioCard, type AudioHandle } from "@/components/AudioCard";
import { track } from "@/lib/analytics";
import { useChoice, type VersionId } from "./choice";

const NUM: Record<VersionId, string> = { a: "1", b: "2" };

/**
 * The preview player on /pregled. With two versions there is a tab for each: a tap plays it and makes it the one the
 * buyer takes. While the second one is still being made, its tab says so and the page picks it up when it is ready.
 */
export function PreviewPlayer({
  src,
  alt,
  altPending,
  id,
  t,
  name,
  who,
  title,
  occasion,
}: {
  src: string;
  alt?: string;
  altPending?: boolean;
  id: string;
  t: string;
  name: string;
  /** "za Ljerku" */
  who: string;
  title?: string;
  occasion?: string;
}) {
  const { version, setVersion, setHeard, setFinished } = useChoice();
  const card = useRef<AudioHandle>(null);
  const router = useRouter();

  useEffect(() => {
    if (!altPending) return;
    let stop = false;
    let timer = 0;
    const until = Date.now() + 5 * 60_000;
    const poll = async () => {
      try {
        const r = await fetch(`/api/pjesma/status?id=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}`, { cache: "no-store" });
        const d = (await r.json()) as { preview?: { alt?: string } };
        if (!stop && d.preview?.alt && d.preview.alt !== "running") return router.refresh();
      } catch {
        /* try again */
      }
      if (!stop && Date.now() < until) timer = window.setTimeout(poll, 4000);
    };
    timer = window.setTimeout(poll, 2500);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [altPending, id, t, router]);

  const pick = (v: VersionId) => {
    if (v === version) return;
    setVersion(v);
    track("preview_version", { verzija: NUM[v] });
    card.current?.switchTo(v === "b" ? alt! : src);
  };

  const tab = (v: VersionId, ready: boolean) => {
    const on = version === v;
    return (
      <button
        type="button"
        aria-pressed={on}
        disabled={!ready}
        onClick={() => pick(v)}
        className={`min-h-12 flex-1 rounded-xl px-3 text-sm font-bold transition-colors ${on ? "bg-white text-ink" : "bg-white/10 text-white hover:bg-white/20"} disabled:animate-pulse disabled:font-semibold disabled:text-white/75`}
      >
        {ready ? `Verzija ${NUM[v]}` : "Verzija 2 stiže…"}
      </button>
    );
  };

  return (
    <AudioCard
      ref={card}
      src={version === "b" && alt ? alt : src}
      seed={`${name}${title ?? ""}${version}`}
      cover={name}
      kicker={occasion ? `${occasion} · pregled` : "pregled"}
      title={title ? `„${title}“` : `Pjesma ${who}`}
      sub={title ? who : undefined}
      top={
        alt || altPending ? (
          <div className="border-b border-white/10 p-3 sm:px-5">
            <p className="mb-2 text-center text-sm text-white/80">Isti tekst, dvije različite izvedbe. Koja ti je draža?</p>
            <div className="flex gap-2">
              {tab("a", true)}
              {tab("b", !!alt)}
            </div>
          </div>
        ) : undefined
      }
      onPlay={() => {
        setHeard();
        track("preview_play");
      }}
      onEnd={() => {
        setFinished();
        track("preview_end", { verzija: NUM[version] });
      }}
    />
  );
}
