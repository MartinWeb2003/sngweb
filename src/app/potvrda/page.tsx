import type { Metadata } from "next";
import { CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { formatPrice, paymentNote } from "@/config/site";
import { Logo } from "@/components/Logo";
import { dbEnabled, getOrder } from "@/lib/db";
import { formatDateHr, orDefault } from "@/lib/order";
import { verifyOrder } from "@/lib/sign";
import { statusLabel } from "@/lib/status";

export const metadata: Metadata = {
  title: "Potvrda uplate",
  robots: { index: false, follow: false },
};

const notices: Record<string, { tone: "ok" | "warn"; text: string }> = {
  ok: { tone: "ok", text: "Uplata je potvrđena i kupac je dobio mail." },
  "ok-bez-maila": { tone: "warn", text: "Uplata je potvrđena, ali mail kupcu nije poslan. Javi mu se ručno." },
  vec: { tone: "ok", text: "Ova narudžba je već bila označena kao plaćena." },
  greska: { tone: "warn", text: "Nešto nije uspjelo. Pokušaj ponovno za minutu." },
};

/** Owner-only page behind the signed link from the order e-mail. */
export default async function ConfirmPage({ searchParams }: PageProps<"/potvrda">) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  const r = typeof sp.r === "string" ? sp.r : "";

  const valid = dbEnabled() && verifyOrder(id, t);
  const order = valid ? await getOrder(id) : null;
  const notice = notices[r];

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-10">
      <Logo />
      <div className="mt-8 rounded-3xl border border-line bg-white p-6 sm:p-8">
        {!order ? (
          <div className="flex items-start gap-3">
            <ShieldAlert className="size-7 shrink-0 text-coral" />
            <div>
              <h1 className="font-display text-xl font-extrabold">Link nije ispravan</h1>
              <p className="mt-1 text-ink-soft">Narudžbu nije moguće pronaći. Otvori link izravno iz maila s narudžbom.</p>
            </div>
          </div>
        ) : (
          <>
            {notice && (
              <p
                role="status"
                className={`mb-5 rounded-xl px-4 py-3 text-sm font-medium ${notice.tone === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-amber-soft text-ink"}`}
              >
                {notice.text}
              </p>
            )}

            <div className="flex items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-extrabold">#{order.id}</h1>
              {order.status !== "ceka_uplatu" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="size-4" /> {statusLabel(order.status)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-sm font-semibold">
                  <Clock className="size-4" /> Čeka uplatu
                </span>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-ink-soft">Iznos</dt>
              <dd className="font-bold">{formatPrice(order.total_eur)}</dd>
              <dt className="text-ink-soft">Kupac</dt>
              <dd>
                {order.customer_name ? `${order.customer_name}, ` : ""}
                {order.customer_email}
              </dd>
              <dt className="text-ink-soft">Za koga</dt>
              <dd>{order.recipient_name}</dd>
              <dt className="text-ink-soft">Paket</dt>
              <dd>
                {order.video ? "Pjesma + video" : "Pjesma"}
                {order.express ? ", hitno" : ""}
              </dd>
              <dt className="text-ink-soft">Prigoda</dt>
              <dd>{orDefault(order.occasion ?? "")}</dd>
              <dt className="text-ink-soft">Naručeno</dt>
              <dd>{new Date(order.created_at).toLocaleString("hr-HR", { timeZone: "Europe/Zagreb" })}</dd>
              {order.paid_at && (
                <>
                  <dt className="text-ink-soft">Plaćeno</dt>
                  <dd>{formatDateHr(order.paid_at.slice(0, 10))}</dd>
                </>
              )}
            </dl>

            {order.status === "ceka_uplatu" && (
              <form method="post" action="/api/order/confirm" className="mt-6">
                <input type="hidden" name="id" value={order.id} />
                <input type="hidden" name="t" value={t} />
                <p className="mb-3 text-sm text-ink-soft">
                  Provjeri u Revolutu da je stiglo <b className="text-ink">{formatPrice(order.total_eur)}</b> s opisom{" "}
                  <b className="text-ink">{paymentNote(order.id)}</b>.
                </p>
                <button
                  type="submit"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-coral font-semibold text-white hover:bg-coral-dark"
                >
                  <CheckCircle2 className="size-5" /> Potvrdi uplatu
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
