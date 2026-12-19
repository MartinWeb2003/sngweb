"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, CheckCircle2, ChevronDown, Copy, CreditCard, Loader2, Mail, Plus, ShieldCheck, Video, Zap } from "lucide-react";
import { formatPrice, musicStyles, occasions, paymentNote, recipientLine, revolutPayUrl, saleOn, siteConfig } from "@/config/site";
import { SongPrice } from "./Price";
import { prigodaPresets, PRIGODA_PARAM } from "@/config/products";
import { track } from "@/lib/analytics";
import { getAttribution } from "@/lib/attribution";
import { CONSENT_EVENT } from "@/lib/consent";
import { currentFbc, trackEvent, trackingAllowed } from "@/lib/meta-pixel";
import { isoDay, orderEventId, orDefault, priceLines, totalOf, validateOrder, type FieldErrors } from "@/lib/order";
import { savePending } from "@/lib/pending";
import { PRESELECT_EVENT } from "@/lib/preselect";
import type { OrderLine, OrderPayload, OrderResponse, PreselectDetail } from "@/types/order";

type Done = { orderId: string; total: number; lines: OrderLine[]; emailed: boolean };

const emptyOrder = (defaults: Partial<OrderPayload>): OrderPayload => ({
  video: false,
  express: false,
  occasion: "",
  recipientName: "",
  musicStyle: "",
  storyDetails: "",
  eventDate: "",
  customerName: "",
  customerEmail: "",
  customerPhone: "",
  website: "",
  ...defaults,
});

/** Fields that live inside the collapsed "more details" panel. */
const EXTRA_FIELDS: (keyof OrderPayload)[] = ["occasion", "musicStyle", "eventDate", "customerName", "customerPhone"];

interface Props {
  /** Which payment the server has set up (from paymentProvider()); only changes the copy. */
  checkout?: "stripe" | "paypal" | "revolut";
  defaultOccasion?: string;
  defaultVideo?: boolean;
  heading?: string;
}

/**
 * One short form: three required fields (for whom, a few words, e-mail), two add-on toggles,
 * and everything else tucked into an optional "more details" panel.
 */
export function OrderConfigurator({ defaultOccasion, defaultVideo, heading = "Složi svoju pjesmu", checkout = "revolut" }: Props) {
  const defaults = { occasion: defaultOccasion ?? "", video: defaultVideo ?? false };
  const [order, setOrder] = useState<OrderPayload>(() => emptyOrder(defaults));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [moreOpen, setMoreOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [redirect, setRedirect] = useState<{ url: string; total: number; online: "stripe" | "paypal" | null } | null>(null);

  // Back button from Revolut restores this page from cache: drop the overlay so the form is usable again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setRedirect(null);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  const cardRef = useRef<HTMLDivElement>(null);

  const lines = priceLines(order);
  const total = totalOf(lines);
  const regularTotal = lines.reduce((s, l) => s + (l.was ?? l.price), 0);
  const sale = saleOn();
  const expressPromo = sale && siteConfig.sale.freeExpressWithVideo;

  const startedRef = useRef(false);
  const set = <K extends keyof OrderPayload>(key: K, value: OrderPayload[K]) => {
    if (!startedRef.current && key !== "website") {
      startedRef.current = true;
      track("form_start", { polje: key });
    }
    setOrder((o) => ({ ...o, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  // Samples pre-select options through a window event.
  useEffect(() => {
    const onPreselect = (e: Event) => {
      const d = (e as CustomEvent<PreselectDetail>).detail;
      setDone(null);
      setOrder((o) => ({
        ...o,
        ...(d.video !== undefined && { video: d.video }),
        ...(d.express !== undefined && { express: d.express }),
        ...(d.occasion && { occasion: d.occasion }),
        ...(d.musicStyle && { musicStyle: d.musicStyle }),
      }));
      // Show what was pre-filled (occasion and style live in the optional panel).
      if (d.occasion || d.musicStyle) setMoreOpen(true);
    };
    window.addEventListener(PRESELECT_EVENT, onPreselect);
    return () => window.removeEventListener(PRESELECT_EVENT, onPreselect);
  }, []);

  // Ad links: ?prigoda=bozic etc. pre-fill the form like the card's "Naruči" button, then scroll to it.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get(PRIGODA_PARAM)?.toLowerCase();
    const preset = slug ? prigodaPresets[slug] : undefined;
    if (!preset) return;
    // Same path as a card's "Naruči" button: the preselect listener above fills the form.
    window.dispatchEvent(new CustomEvent<PreselectDetail>(PRESELECT_EVENT, { detail: preset }));
    // Wait for layout (fonts, the opened panel) so the scroll lands on the section.
    const t = window.setTimeout(() => document.getElementById("narudzba")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    return () => window.clearTimeout(t);
  }, []);

  // Meta "ViewContent": once per page view, when the order section scrolls into view.
  const viewedRef = useRef(false);
  const seenRef = useRef(false); // our own analytics: counts every visitor, consent or not
  const totalRef = useRef(total);
  useEffect(() => {
    totalRef.current = total;
  }, [total]);
  useEffect(() => {
    const el = document.getElementById("narudzba");
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (viewedRef.current || !entries.some((e) => e.isIntersecting)) return;
        if (!seenRef.current) {
          seenRef.current = true;
          track("form_view");
        }
        if (!trackingAllowed()) return; // no consent (yet): nothing is sent to Meta
        viewedRef.current = true;
        trackEvent(
          "ViewContent",
          { content_name: "Narudžba pjesme", content_type: "product", content_ids: ["pjesma"], value: totalRef.current, currency: "EUR" },
          { capi: true },
        );
        io.disconnect();
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    // Accepting cookies while the form is already on screen: observing again re-checks visibility.
    const recheck = () => {
      if (viewedRef.current) return;
      io.unobserve(el);
      io.observe(el);
    };
    window.addEventListener(CONSENT_EVENT, recheck);
    return () => {
      io.disconnect();
      window.removeEventListener(CONSENT_EVENT, recheck);
    };
  }, []);

  const scrollToCard = () => cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const showErrors = (e: FieldErrors) => {
    setErrors(e);
    const keys = (Object.keys(e) as (keyof OrderPayload)[]).filter((k) => e[k]);
    if (!keys.length) return false;
    if (keys.some((k) => EXTRA_FIELDS.includes(k))) setMoreOpen(true);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`#narudzba-forma [name="${keys[0]}"]`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return true;
  };

  const submit = async () => {
    if (showErrors(validateOrder(order))) return;
    setSending(true);
    setServerError("");
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, attribution: getAttribution(), fbc: trackingAllowed() ? currentFbc() : undefined }),
      });
      const data = (await res.json()) as OrderResponse;
      if (data.ok) {
        // Same event ids as the server's Conversions API copies (sent from /api/order), so Meta counts each once.
        if (data.total > 0) {
          const params = {
            value: data.total,
            currency: "EUR",
            content_type: "product",
            content_ids: [order.video ? "pjesma-video" : "pjesma"],
            content_category: order.occasion || "Ostalo",
            num_items: 1,
          };
          trackEvent("InitiateCheckout", params, { eventId: orderEventId("ic", data.orderId) });
          trackEvent("Lead", params, { eventId: orderEventId("lead", data.orderId) });
        }
        if (data.total > 0) savePending({ orderId: data.orderId, total: data.total, payLink: data.payLink });
        // Straight to payment: no "order confirmed" screen until they have actually paid.
        // A short overlay gives the tracking calls time to leave; for Revolut it also shows the amount to type.
        const url = data.payUrl ?? (siteConfig.paymentDetails.revolutLink ? revolutPayUrl(data.orderId) : "");
        if (url && data.total > 0) {
          const online = data.provider === "stripe" || data.provider === "paypal" ? data.provider : null;
          setRedirect({ url, total: data.total, online });
          window.setTimeout(() => window.location.assign(url), online ? 900 : REDIRECT_DELAY_MS);
          return;
        }
        setDone(data);
        scrollToCard();
      } else {
        setServerError(data.error);
        if (data.fields) showErrors(data.fields);
      }
    } catch {
      setServerError(`Veza nije uspjela. Pokušaj ponovno ili nam piši na ${siteConfig.ownerEmail}.`);
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setOrder(emptyOrder(defaults));
    setErrors({});
    setMoreOpen(false);
    setDone(null);
    scrollToCard();
  };

  const soon = !!order.eventDate && (order.eventDate === isoDay(0) || order.eventDate === isoDay(1));
  const extrasSummary = [order.occasion, order.musicStyle].filter(Boolean).join(", ");

  return (
    <section id="narudzba" className="bg-cream-2 py-20 md:py-28">
      {redirect && <RedirectOverlay {...redirect} />}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{heading}</h2>
          <p className="mt-3 text-lg leading-relaxed text-ink-soft">
            Tri polja i plaćanje. Narudžba je potvrđena čim plaćanje prođe.
          </p>
          <ul className="mt-6 space-y-3 text-ink-soft">
            {[
              { icon: Check, text: "Bez registracije" },
              ...(checkout === "paypal"
                ? [
                    { icon: CreditCard, text: "Plaćaš PayPalom ili karticom, bez PayPal računa" },
                    { icon: ShieldCheck, text: "Službeno PayPal plaćanje, podatke kartice ne vidimo" },
                  ]
                : checkout === "stripe"
                ? [
                    { icon: CreditCard, text: "Plaćaš karticom, Apple Payem ili Google Payem" },
                    { icon: ShieldCheck, text: "Službeno Stripe plaćanje, podatke kartice ne vidimo" },
                  ]
                : [
                    { icon: CreditCard, text: "Plaćaš karticom, Apple Payem ili Revolutom" },
                    { icon: ShieldCheck, text: "Sigurno, preko službenog Revolut linka" },
                  ]),
              { icon: Mail, text: "Gotova pjesma stiže na tvoj e-mail" },
            ].map((t) => (
              <li key={t.text} className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-coral text-white">
                  <t.icon className="size-4" />
                </span>
                {t.text}
              </li>
            ))}
          </ul>
        </div>

        <div
          ref={cardRef}
          id="narudzba-forma"
          className="scroll-mt-24 rounded-3xl border border-line bg-white shadow-[0_20px_50px_-25px_rgba(27,21,18,0.35)]"
        >
          {done ? (
            <Confirmation done={done} order={order} onReset={reset} />
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <div className="space-y-5 px-5 pb-6 pt-6 sm:px-8 sm:pt-8">
                <Field
                  label="Za koga je pjesma?"
                  error={errors.recipientName}
                  input={(id, describedBy) => (
                    <input
                      id={id}
                      aria-describedby={describedBy}
                      aria-invalid={!!errors.recipientName}
                      name="recipientName"
                      value={order.recipientName}
                      onChange={(e) => set("recipientName", e.target.value)}
                      placeholder="npr. Ivan, baka Mara, Ana i Marko"
                      autoComplete="off"
                      maxLength={80}
                      className={inputCls(errors.recipientName)}
                    />
                  )}
                />

                <Field
                  label="Par riječi o njima"
                  hint="Može i samo jedna riječ"
                  error={errors.storyDetails}
                  input={(id, describedBy) => (
                    <textarea
                      id={id}
                      aria-describedby={describedBy}
                      aria-invalid={!!errors.storyDetails}
                      name="storyDetails"
                      value={order.storyDetails}
                      onChange={(e) => set("storyDetails", e.target.value)}
                      rows={3}
                      maxLength={3000}
                      placeholder="npr. 30. rođendan, voli pecanje, uvijek kasni"
                      className={`${inputCls(errors.storyDetails)} min-h-24 resize-y py-3 leading-relaxed`}
                    />
                  )}
                />

                <Field
                  label="Tvoj e-mail"
                  hint="Ovdje stiže gotova pjesma"
                  error={errors.customerEmail}
                  input={(id, describedBy) => (
                    <input
                      id={id}
                      type="email"
                      inputMode="email"
                      aria-describedby={describedBy}
                      aria-invalid={!!errors.customerEmail}
                      name="customerEmail"
                      autoComplete="email"
                      value={order.customerEmail}
                      onChange={(e) => set("customerEmail", e.target.value)}
                      placeholder="ime@gmail.com"
                      className={inputCls(errors.customerEmail)}
                    />
                  )}
                />

                <fieldset>
                  <legend className="font-display text-base font-bold">Želiš još nešto? Klikni da dodaš</legend>
                  <p className="mb-3 mt-1 text-sm text-ink-soft">
                    Bez dodataka dobivaš pjesmu (MP3) za <SongPrice />. Video i hitna izrada se ne
                    dodaju sami, označi ih ako ih želiš.
                    {expressPromo && (
                      <>
                        {" "}
                        <b className="text-coral-dark">{siteConfig.sale.name}: uz video je hitna izrada gratis.</b>
                      </>
                    )}
                  </p>
                  <div className="grid gap-3 pt-1 sm:grid-cols-2">
                    <AddOn
                      checked={order.video}
                      onChange={(v) => set("video", v)}
                      icon={<Video className="size-5" />}
                      title="Animirani video"
                      text="Za WhatsApp i Viber"
                      price={`+${formatPrice(siteConfig.pricing.videoAddon)}`}
                      badge="Najpopularnije"
                    />
                    <AddOn
                      checked={order.express}
                      onChange={(v) => set("express", v)}
                      icon={<Zap className="size-5" />}
                      title="Hitna izrada"
                      text={expressPromo && !order.video ? "Gratis uz animirani video" : `Gotovo ${siteConfig.delivery.express}`}
                      price={
                        expressPromo && order.video ? (
                          <>
                            <s className="text-sm font-normal text-ink-soft">+{formatPrice(siteConfig.pricing.expressAddon)}</s>{" "}
                            <span className="text-coral-dark">gratis</span>
                          </>
                        ) : (
                          `+${formatPrice(siteConfig.pricing.expressAddon)}`
                        )
                      }
                      badge={expressPromo ? (order.video ? "Gratis uz video" : "Akcija") : undefined}
                    />
                  </div>
                </fieldset>

                <div className="rounded-2xl border border-line">
                  <button
                    type="button"
                    onClick={() => setMoreOpen((o) => !o)}
                    aria-expanded={moreOpen}
                    aria-controls="vise-detalja"
                    className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left"
                  >
                    <span>
                      <span className="block text-sm font-semibold">Više detalja (neobavezno)</span>
                      <span className="block text-xs text-ink-soft">
                        {extrasSummary || "Prigoda, stil glazbe, datum, ime, mobitel"}
                      </span>
                    </span>
                    <ChevronDown className={`size-5 shrink-0 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
                  </button>

                  {moreOpen && (
                    <div id="vise-detalja" className="animate-rise space-y-5 border-t border-line px-4 pb-5 pt-4">
                      <PillGroup
                        legend="Prigoda"
                        name="occasion"
                        options={occasions}
                        value={order.occasion}
                        onChange={(v) => set("occasion", v)}
                        error={errors.occasion}
                      />
                      <PillGroup
                        legend="Stil glazbe"
                        name="musicStyle"
                        options={musicStyles}
                        value={order.musicStyle}
                        onChange={(v) => set("musicStyle", v)}
                        error={errors.musicStyle}
                      />
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field
                          label="Datum proslave"
                          error={errors.eventDate}
                          input={(id, describedBy) => (
                            <input
                              id={id}
                              type="date"
                              aria-describedby={describedBy}
                              name="eventDate"
                              min={isoDay(0)}
                              value={order.eventDate}
                              onChange={(e) => set("eventDate", e.target.value)}
                              className={inputCls(errors.eventDate)}
                            />
                          )}
                        />
                        <Field
                          label="Tvoje ime"
                          error={errors.customerName}
                          input={(id, describedBy) => (
                            <input
                              id={id}
                              aria-describedby={describedBy}
                              name="customerName"
                              autoComplete="name"
                              value={order.customerName}
                              onChange={(e) => set("customerName", e.target.value)}
                              maxLength={80}
                              className={inputCls(errors.customerName)}
                            />
                          )}
                        />
                        <Field
                          label="Mobitel / WhatsApp"
                          error={errors.customerPhone}
                          input={(id, describedBy) => (
                            <input
                              id={id}
                              type="tel"
                              inputMode="tel"
                              aria-describedby={describedBy}
                              aria-invalid={!!errors.customerPhone}
                              name="customerPhone"
                              autoComplete="tel"
                              value={order.customerPhone}
                              onChange={(e) => set("customerPhone", e.target.value)}
                              placeholder="091 234 5678"
                              className={inputCls(errors.customerPhone)}
                            />
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {soon && !order.express && (
                  <div className="flex flex-col gap-3 rounded-2xl bg-amber-soft p-4 text-sm sm:flex-row sm:items-center" role="status">
                    <p className="flex-1">
                      <b>Proslava je uskoro!</b> Dodaj hitnu izradu ({expressPromo && order.video ? "gratis uz video" : `+${formatPrice(siteConfig.pricing.expressAddon)}`}) za isporuku danas.
                    </p>
                    <button
                      type="button"
                      onClick={() => set("express", true)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-ink px-4 font-semibold text-white"
                    >
                      <Zap className="size-4" /> Dodaj hitnu izradu
                    </button>
                  </div>
                )}

                {/* Honeypot: hidden from people, bots fill it in. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
                  <label>
                    Web stranica
                    <input
                      tabIndex={-1}
                      autoComplete="off"
                      name="website"
                      value={order.website}
                      onChange={(e) => set("website", e.target.value)}
                    />
                  </label>
                </div>

                <p className="text-xs leading-relaxed text-ink-soft">
                  Podatke koristimo samo za izradu i isporuku pjesme.{" "}
                  <a href="/privatnost" className="underline underline-offset-2">
                    Privatnost
                  </a>
                </p>
              </div>

              {serverError && (
                <p role="alert" className="mx-5 mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-8">
                  {serverError}
                </p>
              )}

              <div className="sticky bottom-0 z-10 flex items-center gap-3 rounded-b-3xl border-t border-line bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
                <div className="min-w-0 flex-1" aria-live="polite">
                  <span className="block text-xs text-ink-soft">Ukupno za uplatu</span>
                  <span className="font-display text-2xl font-extrabold tabular-nums">
                    {regularTotal > total && (
                      <s className="mr-1.5 text-base font-semibold text-ink-soft">{formatPrice(regularTotal)}</s>
                    )}
                    {formatPrice(total)}
                  </span>
                  {regularTotal > total && (
                    <span className="block text-xs font-semibold text-coral-dark">Štediš {formatPrice(regularTotal - total)}</span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-coral px-6 text-base font-semibold text-white shadow-[0_8px_20px_-8px_var(--color-coral)] hover:bg-coral-dark disabled:opacity-70 sm:px-8"
                >
                  {sending ? (
                    <>
                      <Loader2 className="size-5 animate-spin" /> Šaljem…
                    </>
                  ) : (
                    <>
                      Naruči i plati <ArrowRight className="size-5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── helpers ───────────────────────── */

const inputCls = (error?: string) =>
  `block w-full min-h-12 rounded-xl border bg-cream/40 px-4 text-base outline-none transition placeholder:text-ink-soft/50 focus:bg-white focus:ring-4 ${
    error ? "border-red-400 focus:ring-red-100" : "border-line focus:border-coral focus:ring-coral/15"
  }`;

function AddOn(props: {
  checked: boolean;
  onChange: (v: boolean) => void;
  icon: ReactNode;
  title: string;
  text: string;
  price: ReactNode;
  badge?: string;
}) {
  return (
    <label
      className={`relative flex cursor-pointer flex-col gap-3 rounded-2xl border-2 p-3 transition ${
        props.checked ? "border-coral bg-coral/5" : "border-dashed border-ink/25 hover:border-ink/50"
      }`}
    >
      {props.badge && (
        <span className="absolute -top-2.5 right-3 rounded-full bg-amber px-2 py-0.5 text-[11px] font-bold">{props.badge}</span>
      )}
      <input type="checkbox" className="peer sr-only" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      <span className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
            props.checked ? "bg-coral text-white" : "bg-cream-2 text-ink"
          }`}
        >
          {props.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{props.title}</span>
          <span className="block text-xs text-ink-soft">{props.text}</span>
        </span>
        <span className="font-display font-bold">{props.price}</span>
      </span>
      {/* Explicit add / added state, so nobody assumes the add-on is already included. */}
      <span
        aria-hidden="true"
        className={`flex min-h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition peer-focus-visible:ring-4 peer-focus-visible:ring-coral/30 ${
          props.checked ? "bg-coral text-white" : "bg-ink/5 text-ink"
        }`}
      >
        {props.checked ? (
          <>
            <Check className="size-4" /> Dodano
          </>
        ) : (
          <>
            <Plus className="size-4" /> Dodaj
          </>
        )}
      </span>
    </label>
  );
}

function PillGroup(props: {
  legend: string;
  name: keyof OrderPayload;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const errId = useId();
  return (
    <fieldset aria-describedby={props.error ? errId : undefined}>
      <legend className="mb-2 font-display text-sm font-bold">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((o) => {
          const on = props.value === o;
          return (
            <label key={o} className="cursor-pointer">
              <input
                type="radio"
                name={props.name}
                value={o}
                checked={on}
                // Clicking the selected pill again clears it (the field is optional).
                onClick={() => on && props.onChange("")}
                onChange={() => props.onChange(o)}
                className="peer sr-only"
              />
              <span
                className={`inline-flex min-h-11 items-center rounded-full border-2 px-4 text-sm font-semibold transition peer-focus-visible:ring-4 peer-focus-visible:ring-coral/30 ${
                  on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30"
                }`}
              >
                {o}
              </span>
            </label>
          );
        })}
      </div>
      {props.error && (
        <p id={errId} className="mt-2 text-sm font-medium text-red-600">
          {props.error}
        </p>
      )}
    </fieldset>
  );
}

function Field(props: { label: string; hint?: string; error?: string; input: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId();
  const msgId = `${id}-msg`;
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-3">
        <span className="font-display text-base font-bold">{props.label}</span>
        {props.hint && <span className="text-xs text-ink-soft">{props.hint}</span>}
      </label>
      {props.input(id, props.error ? msgId : undefined)}
      {props.error && (
        <p id={msgId} className="mt-2 text-sm font-medium text-red-600">
          {props.error}
        </p>
      )}
    </div>
  );
}

/* ───────────────────────── confirmation ───────────────────────── */

function Confirmation({ done, order, onReset }: { done: Done; order: OrderPayload; onReset: () => void }) {
  const pd = siteConfig.paymentDetails;
  const reference = paymentNote(done.orderId);
  const methods = [
    pd.keksPayPhone && { label: "KEKS Pay", value: pd.keksPayPhone },
    pd.iban && { label: "IBAN", value: pd.iban, note: pd.recipient ? `Primatelj: ${pd.recipient}` : undefined },
    pd.revolutTag && { label: "Revolut", value: pd.revolutTag },
  ].filter(Boolean) as { label: string; value: string; note?: string }[];
  const showPayment = siteConfig.showPaymentDetailsOnConfirm && (methods.length > 0 || !!pd.revolutLink);
  const eta = order.express ? siteConfig.delivery.express : `za ${siteConfig.delivery.standard}`;

  const payUrl = pd.revolutLink && done.total > 0 ? revolutPayUrl(done.orderId) : "";

  return (
    <div className="animate-rise p-6 sm:p-8" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="size-10 shrink-0 text-emerald-600" />
        <div>
          <h3 className="font-display text-2xl font-extrabold">Još samo uplata!</h3>
          <p className="text-ink-soft">
            Narudžba {done.orderId} je spremljena. Krećemo s izradom čim platiš.
          </p>
        </div>
      </div>

      {payUrl && <PayNow url={payUrl} total={done.total} />}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-cream p-4">
          <span className="block text-xs text-ink-soft">Broj narudžbe</span>
          <span className="font-display text-2xl font-extrabold">{done.orderId}</span>
        </div>
        <div className="rounded-2xl bg-coral p-4 text-white">
          <span className="block text-xs text-white/80">Ukupno za uplatu</span>
          <span className="font-display text-2xl font-extrabold">{formatPrice(done.total)}</span>
        </div>
      </div>

      <ul className="mt-4 space-y-1 text-sm text-ink-soft">
        {done.lines.map((l) => (
          <li key={l.label} className="flex justify-between gap-3">
            <span>{l.label}</span>
            <span className="tabular-nums">
              {l.was && <s className="mr-1 text-ink-soft">{formatPrice(l.was)}</s>}
              {l.price === 0 ? "gratis" : formatPrice(l.price)}
            </span>
          </li>
        ))}
        <li className="pt-1 text-ink">
          Pjesma za <b>{order.recipientName}</b> · prigoda: {orDefault(order.occasion)} · stil: {orDefault(order.musicStyle)} ·
          isporuka {eta}
        </li>
      </ul>

      <div className="mt-6 rounded-2xl border border-line p-4 sm:p-5">
        {showPayment ? (
          <>
            <h4 className="font-display text-base font-bold">Plaćaš drugačije?</h4>
            <p className="mt-1 text-sm text-ink-soft">
              Upiši iznos <b className="text-ink">{formatPrice(done.total)}</b>. Opis plaćanja s brojem narudžbe već je upisan, samo ga nemoj brisati:
            </p>
            <ul className="mt-3 space-y-2">
              <CopyRow label="Opis plaćanja" value={reference} />
              {methods.map((m) => (
                <CopyRow key={m.label} label={m.label} value={m.value} note={m.note} />
              ))}
            </ul>
          </>
        ) : (
          <p className="leading-relaxed">
            Javit ćemo ti se na <b>{order.customerEmail}</b> unutar 1 sata s detaljima za uplatu.
          </p>
        )}
      </div>

      <p className="mt-4 text-sm text-ink-soft">
        {done.emailed
          ? `Potvrdu narudžbe poslali smo na ${order.customerEmail}.`
          : `Spremi broj narudžbe ${done.orderId}. Za pitanja nam piši na ${siteConfig.ownerEmail}.`}
      </p>

      <button type="button" onClick={onReset} className="mt-6 min-h-11 text-sm font-semibold text-coral underline-offset-4 hover:underline">
        Naruči još jednu pjesmu
      </button>
    </div>
  );
}

const REDIRECT_DELAY_MS = 2800;

/** Full-screen "taking you to payment" step between the form and Revolut. */
function RedirectOverlay({ url, total, online }: { url: string; total: number; online: "stripe" | "paypal" | null }) {
  if (online) {
    return (
      <div role="alertdialog" aria-live="assertive" className="fixed inset-0 z-[60] flex animate-rise items-center justify-center bg-ink/90 p-6 text-center text-white backdrop-blur-sm">
        <div className="max-w-sm">
          <Loader2 className="mx-auto size-8 animate-spin text-coral" />
          <p className="mt-5 text-lg text-white/80">{online === "paypal" ? "Otvaramo službeno PayPal plaćanje" : "Otvaramo sigurno Stripe plaćanje"}</p>
          <p className="font-display text-6xl font-extrabold tracking-tight">{formatPrice(total)}</p>
          <p className="mt-3 text-sm text-white/60">{online === "paypal" ? "PayPal ili kartica" : "Kartica, Apple Pay ili Google Pay"}</p>
          <a href={url} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-coral px-6 font-semibold hover:bg-coral-dark">
            Nastavi na plaćanje <ArrowRight className="size-5" />
          </a>
        </div>
      </div>
    );
  }
  return (
    <div role="alertdialog" aria-live="assertive" className="fixed inset-0 z-[60] flex animate-rise items-center justify-center bg-ink/90 p-6 text-center text-white backdrop-blur-sm">
      <div className="max-w-sm">
        <Loader2 className="mx-auto size-8 animate-spin text-coral" />
        <p className="mt-5 text-lg text-white/80">Otvaramo plaćanje. Na Revolut stranici upiši</p>
        <p className="font-display text-6xl font-extrabold tracking-tight">{formatPrice(total)}</p>
        <p className="mt-3 text-sm text-white/60">Opis s brojem narudžbe već je upisan, nemoj ga brisati.</p>
        {recipientLine() && <p className="mt-2 text-sm font-semibold text-white/85">{recipientLine()}</p>}
        <a href={url} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-coral px-6 font-semibold hover:bg-coral-dark">
          Nastavi na plaćanje <ArrowRight className="size-5" />
        </a>
      </div>
    </div>
  );
}

/**
 * The pay step. Impulse buyers leave if they have to think, so the payment page opens by itself after a
 * short countdown (same tab, works on phones without popup blockers). "Ostani ovdje" stops it.
 */
const REDIRECT_SECONDS = 4;

function PayNow({ url, total }: { url: string; total: number }) {
  const [left, setLeft] = useState(REDIRECT_SECONDS);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    if (stopped) return;
    const tick = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    const go = window.setTimeout(() => window.location.assign(url), REDIRECT_SECONDS * 1000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(go);
    };
  }, [stopped, url]);

  return (
    <div className="mt-6 rounded-2xl bg-coral/10 p-5 ring-2 ring-coral sm:p-6">
      <p className="text-sm text-ink-soft">Na Revolut stranici upiši iznos</p>
      <p className="font-display text-5xl font-extrabold tracking-tight text-ink">{formatPrice(total)}</p>
      <p className="mt-1 text-sm text-ink-soft">Opis s brojem narudžbe već je upisan, nemoj ga brisati.</p>
      {recipientLine() && <p className="mt-1 text-sm font-semibold text-ink">{recipientLine()}</p>}
      <a
        href={url}
        className="mt-5 flex min-h-14 w-full animate-glow items-center justify-center gap-2 rounded-full bg-coral px-6 text-lg font-semibold text-white hover:bg-coral-dark"
      >
        Plati {formatPrice(total)} sada <ArrowRight className="size-5" />
      </a>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-ink-soft">
        <ShieldCheck className="size-4 shrink-0 text-emerald-600" />
        Kartica, Apple Pay ili Revolut, preko službenog Revolut linka.
      </p>
      {!stopped && (
        <p className="mt-3 text-center text-sm text-ink-soft" aria-live="polite">
          Otvaramo plaćanje za {left}…{" "}
          <button type="button" onClick={() => setStopped(true)} className="font-semibold text-ink underline underline-offset-2">
            Ostani ovdje
          </button>
        </p>
      )}
    </div>
  );
}

function CopyRow({ label, value, note }: { label: string; value: string; note?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the value is still visible and selectable */
    }
  };
  return (
    <li className="flex items-center gap-3 rounded-xl bg-cream px-3 py-2">
      <div className="min-w-0 flex-1">
        <span className="block text-xs text-ink-soft">{label}</span>
        <span className="block select-all break-all font-semibold">{value}</span>
        {note && <span className="block text-xs text-ink-soft">{note}</span>}
      </div>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold ring-1 ring-line hover:ring-ink/30"
        aria-label={`Kopiraj ${label}`}
      >
        {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
        {copied ? "Kopirano" : "Kopiraj"}
      </button>
    </li>
  );
}
