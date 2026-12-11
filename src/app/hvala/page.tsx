import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getOrder } from "@/lib/db";
import { fulfillPaid } from "@/lib/fulfill";
import { stripe, stripeEnabled } from "@/lib/stripe";
import { ClearPending } from "./ClearPending";

export const metadata: Metadata = {
  title: "Hvala na narudžbi",
  robots: { index: false, follow: false },
};

/**
 * Where Stripe (and PayPal, via /api/paypal/return) sends buyers after paying. Checks the session itself (and marks the order paid if the
 * webhook hasn't yet), so the page never says "paid" for a payment that didn't happen.
 */
export default async function ThanksPage({ searchParams }: PageProps<"/hvala">) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const sessionId = typeof sp.session_id === "string" ? sp.session_id : "";

  let paid = false;
  if (sessionId && stripeEnabled()) {
    try {
      const s = await stripe().checkout.sessions.retrieve(sessionId);
      const orderId = s.metadata?.order_id ?? s.client_reference_id ?? "";
      if (s.payment_status === "paid" && orderId === id) {
        const r = await fulfillPaid(orderId, { amount: (s.amount_total ?? 0) / 100, currency: s.currency ?? "", via: "Stripe" });
        paid = r === "paid" || r === "already";
      }
    } catch {
      /* unknown session: fall through to the order status */
    }
  }
  if (!paid && id) {
    const row = await getOrder(id);
    paid = !!row && row.status !== "ceka_uplatu";
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        {paid ? (
          <>
            <ClearPending />
            <CheckCircle2 className="size-14 text-emerald-600" />
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight">Hvala, narudžba je potvrđena!</h1>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">
              Narudžba {id && <b className="text-ink">{id}</b>} kreće u izradu. Gotova pjesma stiže na tvoj e-mail za{" "}
              {siteConfig.delivery.standard}, a uz hitnu izradu {siteConfig.delivery.express}.
            </p>
            <p className="mt-3 text-ink-soft">Potvrdu smo ti poslali i na e-mail. Želiš nešto dodati u priču? Samo odgovori na taj mail.</p>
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
        <Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-coral px-6 font-semibold text-white hover:bg-coral-dark">
          Natrag na početnu
        </Link>
      </main>
      <Footer />
    </>
  );
}
