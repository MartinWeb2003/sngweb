import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { dbId } from "@/lib/db";
import { getPaypalOrder, paypalEnabled } from "@/lib/paypal";
import { PaypalPay } from "./PaypalPay";

export const metadata: Metadata = {
  title: "Plaćanje",
  robots: { index: false, follow: false },
};

/**
 * Pay page for a PayPal order (?id=<our order>&token=<PayPal order>). Shows PayPal's own buttons:
 * "Debit or Credit Card" (no PayPal account needed) and PayPal. After paying, /api/paypal/return takes the money.
 */
export default async function PayPage({ searchParams }: PageProps<"/placanje">) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const token = typeof sp.token === "string" ? sp.token : "";
  const order = paypalEnabled() && token ? await getPaypalOrder(token) : null;
  if (!order || !id || dbId(order.orderId) !== dbId(id)) redirect("/#narudzba");
  if (!order.payable) redirect(`/hvala?id=${encodeURIComponent(id)}`);

  return (
    <>
      <Navbar />
      <main className="bg-cream-2 py-16 md:py-24">
        <div className="mx-auto max-w-lg px-4 sm:px-6">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-[0_20px_50px_-25px_rgba(27,21,18,0.35)] sm:p-8">
            <p className="text-sm font-semibold text-ink-soft">Narudžba {id}</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
              Za platiti: {order.amount.replace(/\.00$/, "").replace(".", ",")}&nbsp;€
            </h1>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#e8f1fb] px-3.5 py-1.5 text-sm font-bold text-[#003087]">
              <ShieldCheck className="size-4" /> Službeno PayPal plaćanje
            </p>
            <p className="mt-3 text-ink-soft">
              Plati karticom (PayPal račun nije potreban) ili svojim PayPal računom.
            </p>
            <PaypalPay clientId={process.env.PAYPAL_CLIENT_ID ?? ""} id={id} token={token} />
            <ul className="mt-6 space-y-3 border-t border-line pt-5 text-sm leading-relaxed text-ink-soft">
              <li className="flex gap-2.5">
                <Lock className="mt-0.5 size-4 shrink-0 text-ink" />
                <span>Podatke kartice upisuješ u PayPalov obrazac. Mi ih ne vidimo i ne spremamo.</span>
              </li>
              <li className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ink" />
                <span>Plaćanje obrađuje PayPal, a {siteConfig.brandName} prima samo potvrdu da je plaćanje prošlo.</span>
              </li>
              <li className="flex gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-ink" />
                <span>
                  Čim plaćanje prođe, na e-mail dobivaš potvrdu narudžbe. Pitanja? Piši na{" "}
                  <a href={`mailto:${siteConfig.ownerEmail}`} className="font-semibold text-ink underline underline-offset-2">
                    {siteConfig.ownerEmail}
                  </a>
                  .
                </span>
              </li>
            </ul>
          </div>
          <p className="mt-4 text-center text-sm text-ink-soft">
            Predomislio/la si se? <Link href="/#narudzba" className="underline underline-offset-2">Natrag na narudžbu</Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
