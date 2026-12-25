import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Logo } from "@/components/Logo";
import { dbEnabled, getOrder } from "@/lib/db";
import { fullLyrics } from "@/lib/gift";
import { forWhomRow } from "@/lib/names";
import { giftOrderId } from "@/lib/sign";
import { GiftPlayer } from "./GiftPlayer";

export const dynamic = "force-dynamic";

const giftOf = cache(async (code: string) => {
  let id: string | null = null;
  try {
    id = giftOrderId(decodeURIComponent(code));
  } catch {
    /* broken address */
  }
  const row = id && dbEnabled() ? await getOrder(id) : null;
  return row && row.status !== "ceka_uplatu" ? row : null;
});

export async function generateMetadata({ params }: PageProps<"/poklon/[code]">): Promise<Metadata> {
  const row = await giftOf((await params).code);
  const title = row ? `Pjesma ${forWhomRow(row)}` : "Poklon pjesma";
  const description = "Netko ti je poslao pjesmu. Pojačaj zvuk i pusti je.";
  return {
    title,
    description,
    alternates: { canonical: null },
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", locale: "hr_HR" },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** What the recipient opens: the song, who it is from, their message and the lyrics. No order details, no prices. */
export default async function GiftPage({ params }: PageProps<"/poklon/[code]">) {
  const row = await giftOf((await params).code);
  if (!row) notFound();
  const who = forWhomRow(row);
  const { from, message } = row.gen?.gift ?? {};
  const lyrics = fullLyrics(row);

  return (
    <div className="min-h-dvh bg-cream">
      <main className="mx-auto max-w-xl px-4 pb-12 pt-8 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-coral-dark">Poklon za tebe</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
          Pjesma <span className="text-coral">{who}</span>
        </h1>
        {message && (
          <blockquote className="mt-5 whitespace-pre-line break-words rounded-3xl border border-line bg-white px-5 py-5 text-lg leading-relaxed">
            {message}
          </blockquote>
        )}
        {from && (
          <p className="mt-3 break-words text-lg">
            Šalje: <b>{from}</b>
          </p>
        )}
        <div className="mt-6">
          {row.song_url ? (
            <GiftPlayer src={row.song_url} name={row.recipient_name} who={who} title={row.gen?.title} />
          ) : (
            <p className="rounded-2xl bg-amber-soft p-5">Pjesma se još dovršava. Otvori ovu stranicu ponovno za par minuta.</p>
          )}
        </div>
        {row.song_url && lyrics && (
          <section className="mt-8">
            <h2 className="font-display text-xl font-bold">Tekst pjesme</h2>
            <p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{lyrics}</p>
          </section>
        )}
        <footer className="mt-12 border-t border-line pt-8">
          <Logo className="inline-block" />
          <p className="mt-2 text-ink-soft">Želiš i ti nekome pokloniti pjesmu? Prvo je besplatno poslušaš.</p>
          <Link
            href="/?utm_source=poklon&utm_medium=stranica"
            className="mt-4 inline-flex min-h-12 items-center rounded-full border-2 border-ink px-6 font-semibold hover:bg-ink hover:text-white"
          >
            Složi svoju pjesmu
          </Link>
        </footer>
      </main>
    </div>
  );
}
