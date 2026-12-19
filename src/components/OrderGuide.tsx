"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Copy, Landmark, Mail, Video, Zap } from "lucide-react";
import { formatPrice, paymentNote, recipientLine, revolutPayUrl, siteConfig } from "@/config/site";
import { prigodaPresets, PRIGODA_PARAM } from "@/config/products";
import { trackEvent } from "@/lib/meta-pixel";
import { priceLines, totalOf } from "@/lib/order";
import { SongPrice } from "./Price";
import { PRESELECT_EVENT } from "@/lib/preselect";
import { Hub3Code } from "./Hub3Code";
import type { PreselectDetail } from "@/types/order";

/**
 * Manual ordering (siteConfig.orderMode = "manual"): no form. The buyer picks the options, sees the total,
 * pays it by Revolut or a normal bank transfer to the IBAN, and e-mails the song details with the order code.
 * The code goes into the payment note, so a payment can be matched to its e-mail.
 */
const CODE_KEY = "mp:order-code";

function orderCode() {
  try {
    const saved = sessionStorage.getItem(CODE_KEY);
    if (saved) return saved;
    const code = `${siteConfig.orderPrefix}-${Math.floor(1000 + Math.random() * 9000)}`;
    sessionStorage.setItem(CODE_KEY, code);
    return code;
  } catch {
    return `${siteConfig.orderPrefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
}

const noop = () => () => {};

function CopyBtn({ k, text, copied, copy }: { k: string; text: string; copied: string; copy: (k: string, t: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => copy(k, text)}
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-sm font-semibold hover:border-ink/25"
    >
      {copied === k ? <Check className="size-4 text-coral" /> : <Copy className="size-4" />}
      {copied === k ? "Kopirano" : "Kopiraj"}
    </button>
  );
}

function Toggle({ on, set, icon: Icon, label, price }: { on: boolean; set: (v: boolean) => void; icon: typeof Video; label: string; price: number }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => set(!on)}
      className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-colors ${on ? "border-coral bg-coral/5" : "border-line hover:border-ink/20"}`}
    >
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${on ? "bg-coral text-white" : "bg-cream-2 text-ink-soft"}`}>
        <Icon className="size-5" />
      </span>
      <span className="flex-1 font-semibold">{label}</span>
      <span className="font-semibold text-ink-soft">+{formatPrice(price)}</span>
      <span className={`flex size-6 items-center justify-center rounded-full border-2 ${on ? "border-coral bg-coral text-white" : "border-line"}`}>
        {on && <Check className="size-4" />}
      </span>
    </button>
  );
}

export function OrderGuide({ defaultOccasion, defaultVideo, heading = "Kako naručiti" }: {
  defaultOccasion?: string;
  defaultVideo?: boolean;
  heading?: string;
}) {
  const [video, setVideo] = useState(!!defaultVideo);
  const [express, setExpress] = useState(false);
  const [occasion, setOccasion] = useState(defaultOccasion ?? "");
  // Stable per browser tab (sessionStorage); the server renders a placeholder.
  const code = useSyncExternalStore(noop, orderCode, () => `${siteConfig.orderPrefix}-····`);
  const [copied, setCopied] = useState("");

  // Pricing cards and samples pre-select options through a window event (same as the old form).
  useEffect(() => {
    const onPreselect = (e: Event) => {
      const d = (e as CustomEvent<PreselectDetail>).detail;
      if (d.video !== undefined) setVideo(d.video);
      if (d.express !== undefined) setExpress(d.express);
      if (d.occasion) setOccasion(d.occasion);
    };
    window.addEventListener(PRESELECT_EVENT, onPreselect);
    return () => window.removeEventListener(PRESELECT_EVENT, onPreselect);
  }, []);

  // Ad links: ?prigoda=bozic pre-selects like the card's "Naruči" button, then scrolls here.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get(PRIGODA_PARAM)?.toLowerCase();
    const preset = slug ? prigodaPresets[slug] : undefined;
    if (!preset) return;
    window.dispatchEvent(new CustomEvent<PreselectDetail>(PRESELECT_EVENT, { detail: preset }));
    const t = window.setTimeout(() => document.getElementById("narudzba")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    return () => window.clearTimeout(t);
  }, []);

  const p = siteConfig.pricing;
  const pay = siteConfig.paymentDetails;
  const lines = priceLines({ video, express });
  const total = totalOf(lines);
  const pkg = ["pjesma", video && "video", express && "hitna izrada"].filter(Boolean).join(" + ");
  const email = siteConfig.ownerEmail;

  const template = [
    `Kod narudžbe: ${code}`,
    `Paket: ${pkg} (${formatPrice(total)})`,
    `Uplaćeno preko: Revolut / bankovna uplata`,
    "",
    "Za koga je pjesma (ime):",
    `Prigoda: ${occasion}`,
    "Par riječi o osobi (nadimci, fore, uspomene):",
    "Stil glazbe (po želji):",
    "Datum proslave (po želji):",
    "Tvoje ime:",
  ].join("\n");
  const mailto = `mailto:${email}?subject=${encodeURIComponent(`Narudžba ${code}`)}&body=${encodeURIComponent(template.replace(/\n/g, "\r\n"))}`;

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? "" : c)), 1800);
    } catch {
      /* clipboard blocked: the text is visible anyway */
    }
  };

  const track = (name: "InitiateCheckout" | "Lead", method: string) =>
    trackEvent(name, { value: total, currency: "EUR", content_category: occasion || "Ostalo", method });

  const steps = [
    { t: "Odaberi paket", d: "Kalkulator pokazuje koliko točno uplatiti." },
    {
      t: "Uplati iznos",
      d: `${pay.iban ? "Iz aplikacije svoje banke, kao bilo koji račun" : "Revolutom"}. U opis upiši svoj kod narudžbe i ime slavljenika.`,
    },
    { t: "Pošalji nam detalje na mail", d: "Za koga je pjesma i par riječi o toj osobi. Gumb otvara mail s već pripremljenim predloškom." },
  ];

  return (
    <section id="narudzba" className="bg-cream-2 py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{heading}</h2>
          <p className="mt-3 text-lg leading-relaxed text-ink-soft">
            Uplatiš iznos i pošalješ nam par riječi na mail. S izradom krećemo čim vidimo uplatu, a gotova pjesma stiže na tvoj
            e-mail za {siteConfig.delivery.standard}.
          </p>
          <ol className="mt-6 space-y-4">
            {steps.map((s, i) => (
              <li key={s.t} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-coral font-display font-bold text-white">{i + 1}</span>
                <div>
                  <p className="font-semibold">{s.t}</p>
                  <p className="text-ink-soft">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div id="narudzba-forma" className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 shadow-[0_20px_50px_-25px_rgba(27,21,18,0.35)] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold">1. Odaberi paket</h3>
            <span className="rounded-full bg-amber-soft px-3 py-1 text-sm font-semibold">
              Tvoj kod: <span className="font-mono">{code}</span>
            </span>
          </div>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 rounded-2xl border-2 border-coral bg-coral/5 px-4 py-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-coral text-white">
                <Check className="size-5" />
              </span>
              <span className="flex-1 font-semibold">Personalizirana pjesma (MP3)</span>
              <span className="font-semibold"><SongPrice /></span>
            </div>
            <Toggle on={video} set={setVideo} icon={Video} label="Animirani video (MP4)" price={p.videoAddon} />
            <Toggle on={express} set={setExpress} icon={Zap} label={`Hitna izrada, gotovo ${siteConfig.delivery.express}`} price={p.expressAddon} />
          </div>
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-lg text-ink-soft">Za uplatu</span>
            <span className="font-display text-4xl font-extrabold tracking-tight">{formatPrice(total)}</span>
          </div>

          <h3 className="mt-8 font-display text-xl font-bold">2. Uplati {formatPrice(total)}</h3>
          {pay.iban ? (
            <div className="mt-3 rounded-2xl border-2 border-coral/30 bg-coral/5 p-4 sm:p-5">
              <p className="flex items-center gap-2 font-semibold">
                <Landmark className="size-5 text-coral" /> Iz svoje banke, kao da plaćaš bilo koji račun
              </p>
              <p className="mt-1 text-sm text-ink-soft">Otvori novo plaćanje u aplikaciji svoje banke i prepiši ova četiri podatka.</p>
              <dl className="mt-4 divide-y divide-line rounded-xl bg-white">
                {[
                  { k: "Primatelj", v: pay.recipient, c: pay.recipient },
                  { k: "IBAN", v: pay.iban, c: pay.iban.replace(/\s/g, ""), mono: true },
                  { k: "Iznos", v: formatPrice(total), c: String(total) },
                  { k: "Opis plaćanja", v: `${code} + ime slavljenika`, c: `${code} ` },
                ]
                  .filter((r) => r.v)
                  .map((r) => (
                    <div key={r.k} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2.5">
                      <dt className="text-sm text-ink-soft">{r.k}</dt>
                      <dd className="flex items-center gap-2 font-semibold">
                        <span className={r.mono ? "font-mono text-[0.95em]" : ""}>{r.v}</span>
                        <CopyBtn k={r.k} text={r.c} copied={copied} copy={copy} />
                      </dd>
                    </div>
                  ))}
              </dl>
              {siteConfig.hub3Barcode && pay.recipient && (
                <Hub3Code amountEur={total} recipient={pay.recipient} iban={pay.iban} description={`${code} pjesma`} fileName={`uplata-${code}.png`} />
              )}
              <p className="mt-3 text-sm text-ink-soft">
                Kod u opisu nam govori čija je uplata. Novac obično stigne isti ili sljedeći radni dan.
              </p>
              <details className="mt-1 text-sm text-ink-soft">
                <summary className="cursor-pointer select-none underline decoration-line underline-offset-2">Banka traži još podataka?</summary>
                <p className="mt-1">
                  BIC/SWIFT: <span className="font-semibold text-ink">{pay.bic}</span>, banka: {pay.bankName}. IBAN počinje s LT jer je
                  Revolut banka iz Litve, a to je obična uplata u eurima unutar EU.
                </p>
              </details>
            </div>
          ) : null}
          {pay.revolutLink &&
            (pay.iban ? (
              <p className="mt-3 text-sm text-ink-soft">
                Imaš Revolut?{" "}
                <a
                  href={revolutPayUrl(code)}
                  target="_blank"
                  rel="noopener"
                  onClick={() => track("InitiateCheckout", "revolut")}
                  className="font-semibold text-coral-dark underline underline-offset-2"
                >
                  Plati preko linka
                </a>{" "}
                (opis je već upisan, iznos upiši sam/a).
              </p>
            ) : (
              <div className="mt-3">
                <a
                  href={revolutPayUrl(code)}
                  target="_blank"
                  rel="noopener"
                  onClick={() => track("InitiateCheckout", "revolut")}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-coral px-6 font-semibold text-white hover:bg-coral-dark"
                >
                  Plati {formatPrice(total)} Revolutom
                </a>
                <p className="mt-2 text-sm text-ink-soft">
                  Iznos upiši sam/a, opis uplate je već upisan ({paymentNote(code)}). {recipientLine()}
                </p>
              </div>
            ))}

          <h3 className="mt-8 font-display text-xl font-bold">3. Pošalji nam detalje</h3>
          <p className="mt-2 text-ink-soft">
            Gumb otvara mail s predloškom. Samo popuni prazna polja i pošalji na <span className="font-semibold text-ink">{email}</span>.
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <a
              href={mailto}
              onClick={() => track("Lead", "email")}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 font-semibold text-white hover:bg-ink/85"
            >
              <Mail className="size-5" /> Otvori mail s predloškom
            </a>
            <button
              type="button"
              onClick={() => copy("tpl", template)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-line px-6 font-semibold hover:border-ink/25"
            >
              {copied === "tpl" ? <Check className="size-5 text-coral" /> : <Copy className="size-5" />}
              {copied === "tpl" ? "Kopirano" : "Kopiraj predložak"}
            </button>
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Kratko možeš napisati i u opis uplate, npr. „{code} Ana 30. rođendan”, a detalje pošalji mailom.
          </p>
        </div>
      </div>
    </section>
  );
}
