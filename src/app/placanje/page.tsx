import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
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
              Za platiti: {order.amount.replace(/\.00$/, "")}&nbsp;€
            </h1>
            <p className="mt-2 text-ink-soft">
              Plati karticom, bez PayPal računa, ili PayPalom. Plaćanje ide sigurno preko PayPala.
            </p>
            <PaypalPay clientId={process.env.PAYPAL_CLIENT_ID ?? ""} id={id} token={token} />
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
