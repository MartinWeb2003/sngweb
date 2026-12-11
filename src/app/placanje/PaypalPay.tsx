"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

interface PaypalButton {
  isEligible: () => boolean;
  render: (el: HTMLElement) => Promise<void>;
}
interface PaypalSdk {
  FUNDING: { CARD: string; PAYPAL: string };
  Buttons: (o: Record<string, unknown>) => PaypalButton;
}

const SDK_ID = "paypal-sdk";

/** PayPal's card button (guest card form, no account) and PayPal button for an order we already created. */
export function PaypalPay({ clientId, id, token }: { clientId: string; id: string; token: string }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const ppRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "paying" | "error">("loading");

  useEffect(() => {
    let gone = false;
    const done = () => {
      setState("paying");
      window.location.href = `/api/paypal/return?id=${encodeURIComponent(id)}&token=${encodeURIComponent(token)}`;
    };
    const mount = async () => {
      const pp = (window as unknown as { paypal?: PaypalSdk }).paypal;
      if (!pp || gone) return;
      const common = {
        createOrder: () => token,
        onApprove: done,
        onError: () => setState("error"),
        style: { shape: "pill", height: 48, label: "pay" },
      };
      const card = pp.Buttons({ ...common, fundingSource: pp.FUNDING.CARD, style: { shape: "pill", height: 48, color: "black" } });
      const paypal = pp.Buttons({ ...common, fundingSource: pp.FUNDING.PAYPAL });
      if (card.isEligible() && cardRef.current) await card.render(cardRef.current);
      if (paypal.isEligible() && ppRef.current) await paypal.render(ppRef.current);
      if (!gone) setState("ready");
    };
    // One script for the page; every effect run (React runs effects twice in dev) waits for it.
    let el = document.getElementById(SDK_ID) as HTMLScriptElement | null;
    if (!el) {
      el = document.createElement("script");
      el.id = SDK_ID;
      el.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=EUR&intent=capture&components=buttons&enable-funding=card&disable-funding=paylater,credit`;
      document.head.appendChild(el);
    }
    const onError = () => !gone && setState("error");
    if ((window as unknown as { paypal?: PaypalSdk }).paypal) mount();
    else {
      el.addEventListener("load", mount);
      el.addEventListener("error", onError);
    }
    return () => {
      gone = true;
      el?.removeEventListener("load", mount);
      el?.removeEventListener("error", onError);
    };
  }, [clientId, id, token]);

  return (
    <div className="mt-6">
      {state === "loading" && (
        <p className="flex items-center gap-2 text-ink-soft">
          <Loader2 className="size-5 animate-spin" /> Učitavam plaćanje…
        </p>
      )}
      {state === "paying" && (
        <p className="flex items-center gap-2 font-semibold">
          <Loader2 className="size-5 animate-spin" /> Potvrđujem plaćanje, ne zatvaraj stranicu…
        </p>
      )}
      {state === "error" && (
        <p className="rounded-xl bg-coral/10 p-3 text-sm">
          Plaćanje se nije učitalo. Osvježi stranicu ili nam piši na mail pa ćemo ti poslati link za plaćanje.
        </p>
      )}
      <div className={state === "paying" ? "hidden" : "space-y-3"}>
        <div ref={cardRef} />
        <div ref={ppRef} />
      </div>
    </div>
  );
}
