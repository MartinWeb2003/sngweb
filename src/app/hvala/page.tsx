import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { hasLyricsPdf } from "@/config/packages";
import { autoFullPossible } from "@/lib/autosong";
import { getOrder } from "@/lib/db";
import { fulfillPaid } from "@/lib/fulfill";
import { GIFT_LIMITS } from "@/lib/gift";
import { forWhomRow } from "@/lib/names";
import { confirmEnabled, giftUrl, lyricsPdfUrl, signPay, verifyPay } from "@/lib/sign";
import { stripe, stripeEnabled } from "@/lib/stripe";
import { ClearPending } from "./ClearPending";
import { SongPanel } from "./SongPanel";

export const metadata: Metadata = {
  title: "Hvala na narudžbi",
  robots: { index: false, follow: false },
};

/**
 * Where Stripe (and PayPal, via /api/paypal/return) sends buyers after paying. Checks the session itself (and marks the order paid if the
 * webhook hasn't yet), so the page never says "paid" for a payment that didn't happen. With the order's own link (&t=) or
 * a paid session it is also where the buyer hears the finished song and sends it as a gift; the number alone shows nothing.
 */
// A payment first seen here starts the song in after(), which needs a few minutes.
export const maxDuration = 300;

export default async function ThanksPage({ searchParams }: PageProps<"/hvala">) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const sessionId = typeof sp.session_id === "string" ? sp.session_id : "";

  let paid = false;
  let own = verifyPay(id, typeof sp.t === "string" ? sp.t : "");
  if (sessionId && stripeEnabled()) {
    try {
      const s = await stripe().checkout.sessions.retrieve(sessionId);
      const orderId = s.metadata?.order_id ?? s.client_reference_id ?? "";
      if (s.payment_status === "paid" && orderId === id) {
        own = true;
        const r = await fulfillPaid(orderId, { amount: (s.amount_total ?? 0) / 100, currency: s.currency ?? "", via: "Stripe" });
        paid = r === "paid" || r === "already";
      }
    } catch (e) {
      // Unknown session, or a payment we couldn't save yet (Stripe's webhook sends it again): go by the order's status.
      console.error("[hvala]", e instanceof Error ? e.message : e);
    }
  }
  const row = id ? await getOrder(id) : null;
  if (!paid) paid = !!row && row.status !== "ceka_uplatu";
  const song = paid && own && confirmEnabled() && row && (row.song_url || row.gen?.full || autoFullPossible(row)) ? row : null;
  const eta = row?.express ? siteConfig.delivery.express : `za ${siteConfig.delivery.standard}`;

  return (
    <>
      <Navbar />
      <main className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
        {paid ? (
          <>
            <ClearPending />
            <CheckCircle2 className="size-14 text-emerald-600" />
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight">Hvala, narudžba je potvrđena!</h1>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">
              {song ? (
                <>Cijela pjesma stiže ovdje i na tvoj e-mail.</>
              ) : (
                <>
                  Narudžba {id && <b className="text-ink">{id}</b>} kreće u izradu. Gotova pjesma stiže na tvoj e-mail{" "}
                  {row ? eta : "u roku koji piše uz tvoj paket"}. Potvrdu smo ti već poslali.
                </>
              )}
            </p>
            {song && (
              <div className="w-full">
                <SongPanel
                  id={song.id}
                  t={signPay(song.id)}
                  name={song.recipient_name}
                  who={forWhomRow(song)}
                  title={song.gen?.title}
                  url={song.song_url ?? undefined}
                  giftUrl={giftUrl(song.id)}
                  gift={song.gen?.gift ?? {}}
                  limits={GIFT_LIMITS}
                  pdfUrl={hasLyricsPdf(song) && song.gen?.preview_lyrics ? lyricsPdfUrl(song.id) : undefined}
                  videoNote={song.video ? `Animirani video stiže na tvoj e-mail ${eta}.` : undefined}
                />
              </div>
            )}
          </>
        ) : (
          <>
            <Clock className="size-14 text-amber" />
            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight">Narudžba još nije potvrđena</h1>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">
              Plaćanje još nije potvrđeno, a narudžba vrijedi tek kad plaćanje prođe. Ako si upravo platio/la, osvježi stranicu za
              minutu. Ako je plaćanje prekinuto, vrati se na narudžbu i pokušaj ponovno ili nam piši na {siteConfig.ownerEmail}.
            </p>
          </>
        )}
        <Link href="/" className={`mt-8 inline-flex min-h-12 items-center rounded-full px-6 font-semibold ${song ? "underline underline-offset-4" : "bg-coral text-white hover:bg-coral-dark"}`}>
          Natrag na početnu
        </Link>
      </main>
      <Footer />
    </>
  );
}
