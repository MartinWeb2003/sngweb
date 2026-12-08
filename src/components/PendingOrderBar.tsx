"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Clock, X } from "lucide-react";
import { formatPrice, revolutPayUrl } from "@/config/site";
import { clearPending, readPending, type PendingOrder } from "@/lib/pending";

/**
 * Top bar for visitors who ordered but didn't pay: "Your order #PJ-1234 is waiting · Pay 25 €".
 * Asks the server first, so it never shows for an order that has been marked paid.
 */
export function PendingOrderBar() {
  const [order, setOrder] = useState<PendingOrder | null>(null);

  useEffect(() => {
    const p = readPending();
    if (!p) return;
    let alive = true;
    fetch(`/api/order/status?id=${encodeURIComponent(p.orderId)}`)
      .then((r) => r.json() as Promise<{ status: string }>)
      .then(({ status }) => {
        if (!alive) return;
        if (status === "unpaid") setOrder(p);
        else if (status === "paid") clearPending();
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!order) return null;
  const id = order.orderId.replace(/^#/, "");

  return (
    <div role="status" className="relative z-50 bg-ink text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Clock className="size-5 shrink-0 text-amber" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm leading-snug">
          Tvoja narudžba <b>{id}</b> čeka uplatu. Krećemo s izradom čim platiš.
        </p>
        <a
          href={order.payLink || revolutPayUrl(order.orderId)}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-coral px-4 text-sm font-semibold hover:bg-coral-dark"
        >
          Plati {formatPrice(order.total)} <ArrowRight className="size-4" />
        </a>
        <button
          type="button"
          onClick={() => {
            clearPending();
            setOrder(null);
          }}
          aria-label="Sakrij"
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
