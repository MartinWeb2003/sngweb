import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HeartHandshake, MessageCircle } from "lucide-react";
import { saleOn, siteConfig } from "@/config/site";
import { DEFAULT_PACKAGE, packageOfRow, type PackageId } from "@/config/packages";
import { offersFor, pdfFor } from "@/lib/test-order";
import { Logo } from "@/components/Logo";
import { dbEnabled, getOrder } from "@/lib/db";
import { songPageUrl, verifyPay } from "@/lib/sign";
import { forWhomRow } from "@/lib/names";
import { ChoiceProvider } from "./choice";
import { WhyNot } from "./WhyNot";
import { PreviewSeen } from "./PreviewSeen";
import { PreviewWait } from "./PreviewWait";
import { RestTeaser } from "./RestTeaser";
import { OfferPicker } from "./OfferPicker";
import { PreviewPlayer } from "./PreviewPlayer";

export const metadata: Metadata = {
  title: "Tvoj pregled pjesme",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const kindOf = (url: string) => {
  const path = url.split("?")[0].toLowerCase();
  if (/\.(mp4|webm|mov)$/.test(path)) return "video";
  if (/\.(mp3|m4a|aac|wav|ogg)$/.test(path)) return "audio";
  return "link";
};

const httpsOnly = (u?: string | null) => {
  try {
    return u && new URL(u).protocol === "https:" ? u : "";
  } catch {
    return "";
  }
};

/**
 * The page the preview e-mail opens: play the ~60 s preview, then pay for the full song (same signed token as /plati).
 */
export default async function PreviewPage({ searchParams }: PageProps<"/pregled">) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  if (!dbEnabled() || !verifyPay(id, t)) redirect("/");

  const row = await getOrder(id);
  if (!row) redirect("/");
  if (row.status !== "ceka_uplatu") redirect(songPageUrl(row.id));

  const src = httpsOnly(row.preview_url) || httpsOnly(typeof sp.u === "string" ? sp.u : "");
  const kind = src ? kindOf(src) : null;
  const gen = row.gen;
  const waiting = !src && !!gen && gen.stage !== "rucno";
  const auto = gen?.stage === "gotovo";
  const alt = kind === "audio" && gen?.alt?.url && httpsOnly(gen.alt.url) ? gen.alt.url : undefined;
  const altPending = kind === "audio" && auto && !alt && gen?.alt?.task.status === "running";
  const who = forWhomRow(row);
  const offers = offersFor(row);
  const own = packageOfRow(row)?.id;
  // Automatic previews: preselect the song alone (made and sent in minutes, the easiest yes); the video is the upgrade.
  const want: PackageId = own === "pozivnica" ? own : auto ? "pjesma" : gen ? DEFAULT_PACKAGE : (own ?? DEFAULT_PACKAGE);
  const initial = offers.some((o) => o.id === want) ? want : offers[0].id;
  const cheapest = [...offers].sort((a, b) => a.price - b.price)[0];
  const payBase = `/plati?id=${encodeURIComponent(row.id)}&t=${encodeURIComponent(t)}`;
  const g = siteConfig.guarantee;
  const delivery = row.express ? siteConfig.delivery.express : `za ${siteConfig.delivery.standard}`;
  const chorus = auto && gen?.preview_lyrics ? gen.preview_lyrics.replace(/^\s*\[[^\]]*\]\s*$/gm, "").trim() : "";

  return (
    <ChoiceProvider two={!!alt} version={alt && gen?.pick === "b" ? "b" : "a"} pkg={initial}>
    <div className="min-h-dvh bg-cream">
      <PreviewSeen />
      <header className="mx-auto flex max-w-xl items-center justify-between px-4 py-5">
        <Link href="/" aria-label="Početna">
          <Logo />
        </Link>
        <span className="font-mono text-xs text-ink-soft">#{row.id}</span>
      </header>

      <main className="mx-auto max-w-xl px-4 pb-28">
        <p className="text-sm font-semibold uppercase tracking-wide text-coral-dark">{waiting ? "Tvoja pjesma nastaje" : "Tvoj besplatni pregled"}</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
          {waiting ? "Nastaje pjesma " : "Pjesma "}
          <span className="text-coral">{who}</span>
        </h1>
        {auto && gen?.title && kind !== "audio" && <p className="mt-2 font-display text-xl font-bold text-ink-soft">„{gen.title}“</p>}
        {!waiting && src && <p className="mt-3 text-lg leading-relaxed text-ink-soft">Pojačaj zvuk i pusti {gen?.preview_seconds ? `prvih ${gen.preview_seconds} sekundi` : "pregled"}.</p>}
        {sp.greska === "1" && (
          <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            Tvoj odabir se nije spremio, ništa nije naplaćeno. Pokušaj još jednom.
          </p>
        )}

        <div id="slusaj" className="mt-6 scroll-mt-4 overflow-hidden rounded-3xl border border-line bg-white p-4 shadow-[0_20px_50px_-25px_rgba(27,21,18,0.35)] sm:p-5">
          {waiting && <PreviewWait id={row.id} t={t} name={row.recipient_name} initial={gen!.stage} />}
          {kind === "video" && (
            <video src={src} controls playsInline preload="metadata" className="aspect-[9/16] max-h-[70dvh] w-full rounded-2xl bg-ink object-contain" />
          )}
          {kind === "audio" && (
            <PreviewPlayer
              src={src}
              alt={alt}
              altPending={altPending}
              id={row.id}
              t={t}
              name={row.recipient_name}
              who={who}
              title={auto ? gen?.title : undefined}
              occasion={row.occasion ?? undefined}
            />
          )}
          {kind === "link" && (
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-ink text-lg font-semibold text-white hover:bg-ink/90"
            >
              ▶ Poslušaj pregled
            </a>
          )}
          {!kind && !waiting && (
            <p className="rounded-2xl bg-amber-soft p-4 text-sm">
              Pregled još nije spreman. Stiže na tvoj e-mail {siteConfig.preview.manualEta}, a ovdje se pojavi čim ga pošaljemo.
            </p>
          )}
          {chorus && (
            <details className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm">
              <summary className="cursor-pointer font-semibold">Tekst pregleda</summary>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-soft">{chorus}</p>
            </details>
          )}
        </div>

        {src && auto && gen?.rest_lyrics && <RestTeaser lyrics={gen.rest_lyrics} />}

        {src && (
          <section id="paketi" className="mt-8 scroll-mt-4 rounded-3xl bg-white p-5 ring-2 ring-coral sm:p-6">
            <h2 className="font-display text-2xl font-extrabold">Sviđa ti se? Odaberi paket</h2>
            <p className="mb-4 mt-1 text-ink-soft">
              {auto ? "Cijela pjesma je nastavak ovog pregleda i stiže na e-mail par minuta nakon plaćanja." : `Cijela pjesma stiže na e-mail ${delivery}.`}
            </p>
            <OfferPicker
              offers={offers}
              main={auto ? ["pjesma", "standard"] : undefined}
              payBase={payBase}
              note={auto ? "pjesma stiže par minuta nakon plaćanja" : `pjesma stiže ${delivery}`}
              pdf={gen?.preview_lyrics ? pdfFor(row) : null}
              sale={saleOn() ? { name: siteConfig.sale.name, endsLabel: siteConfig.sale.endsLabel } : null}
            />
          </section>
        )}
        {src && <WhyNot cheapest={cheapest} />}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="flex gap-3 rounded-2xl border border-line bg-white/70 p-4 text-sm">
            <HeartHandshake className="size-6 shrink-0 text-coral" />
            <p>
              <b className="block text-ink">{g.title}.</b>
              <span className="text-ink-soft">Javi nam se unutar {g.days} dana od isporuke i vraćamo cijeli iznos.</span>
            </p>
          </div>
          <div className="flex gap-3 rounded-2xl border border-line bg-white/70 p-4 text-sm">
            <MessageCircle className="size-6 shrink-0 text-coral" />
            <p>
              <b className="block text-ink">Imaš pitanje?</b>
              <span className="text-ink-soft">
                Odgovori na mail s pregledom ili piši na{" "}
                <a href={`mailto:${siteConfig.ownerEmail}`} className="underline underline-offset-2">
                  {siteConfig.ownerEmail}
                </a>
                .
              </span>
            </p>
          </div>
        </div>
      </main>
    </div>
    </ChoiceProvider>
  );
}
