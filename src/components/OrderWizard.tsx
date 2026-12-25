"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Headphones, HeartHandshake, Loader2, Plus, RefreshCw, Zap } from "lucide-react";
import { formatPrice, occasionCategory, occasions, recipientLine, siteConfig, topOccasions, topStyles } from "@/config/site";
import { DEFAULT_PACKAGE, packageById, type PackageId } from "@/config/packages";
import { prigodaPresets, PRIGODA_PARAM } from "@/config/products";
import { INVITE_QUESTIONS, questionsFor, recipientFrom, VOICES, pronouns } from "@/config/questions";
import { testimonials } from "@/config/testimonials";
import { PackagePicker } from "./PackagePicker";
import { track } from "@/lib/analytics";
import { getAttribution } from "@/lib/attribution";
import { CONSENT_EVENT } from "@/lib/consent";
import { currentFbc, trackEvent, trackingAllowed } from "@/lib/meta-pixel";
import { isoDay, orderEventId, validateOrder } from "@/lib/order";
import { savePending } from "@/lib/pending";
import { PRESELECT_EVENT } from "@/lib/preselect";
import type { OrderPayload, OrderResponse, PreselectDetail } from "@/types/order";

/** Screens: 1 who, 2 kind, 3 question, 4 question (+ date), 5 package (manual preview only), 6 e-mail. */
const ALL_STEPS = 6;
const INVITE_OCCASION = occasions.find((o) => o.startsWith("Pozivnica")) ?? "";
/** "Pozivnica za krštenje" typed under Ostalo is an invitation order too. */
const isInvite = (occasion: string) => /pozivnic/i.test(occasion);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Props {
  defaultPackage?: PackageId;
  checkout?: "stripe" | "paypal" | "revolut";
  defaultOccasion?: string;
  defaultVideo?: boolean;
  heading?: string;
}

interface State {
  who: string; // who it is for, or the event for invitations, as typed
  name: string;
  occasion: string;
  style: string;
  voice: string;
  q: [number, number]; // which question of each list is shown
  a1: string;
  a2: string;
  mention: string;
  pkg: PackageId;
  date: string;
  email: string;
  customerName: string;
  phone: string;
  website: string; // honeypot
}

type Done = { orderId: string; email: string; emailed: boolean; preview: boolean };

/**
 * The order, one small question per screen (like a chat, not a form): who it is for, occasion and sound,
 * two heartfelt questions, the package, and the e-mail. By default it sends the order without payment and we
 * e-mail a free ~60 s preview first ("Poslušaj prije plaćanja"); "Plati odmah" goes straight to checkout.
 */
export function OrderWizard({ defaultOccasion, defaultPackage, defaultVideo, heading = "Složi svoju pjesmu", checkout = "stripe" }: Props) {
  void defaultVideo;
  void checkout; // every provider opens from the same /api/order answer
  const previewOn = siteConfig.preview.enabled;
  // Automatic preview: the package is picked on /pregled after listening, so the package screen is skipped.
  const autoOn = previewOn && siteConfig.preview.auto;
  const STEPS = autoOn ? ALL_STEPS - 1 : ALL_STEPS;
  const scr = (n: number) => (autoOn && n >= 5 ? n + 1 : n);
  const initial = (): State => ({
    who: "",
    name: "",
    occasion: defaultOccasion ?? (defaultPackage === "pozivnica" ? INVITE_OCCASION : ""),
    style: "",
    voice: "",
    q: [0, 0],
    a1: "",
    a2: "",
    mention: "",
    pkg: defaultPackage ?? DEFAULT_PACKAGE,
    date: "",
    email: "",
    customerName: "",
    phone: "",
    website: "",
  });
  const [s, setS] = useState<State>(initial);
  const [step, setStep] = useState(1);
  const [err, setErr] = useState("");
  const [sending, setSending] = useState<"preview" | "pay" | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [redirect, setRedirect] = useState<{ url: string; total: number; online: boolean } | null>(null);
  const [contact, setContact] = useState(false); // name and phone on the last screen, folded away at first
  const cardRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  const invite = s.pkg === "pozivnica" || isInvite(s.occasion);
  const recipient = recipientFrom(s.who);
  const p = pronouns(recipient?.g ?? "pl");
  const [list1, list2] = invite ? [[INVITE_QUESTIONS[0]], [INVITE_QUESTIONS[1]]] : questionsFor(recipient?.rel ?? "prijatelj", recipient?.g ?? "pl");
  const q1 = list1[s.q[0] % list1.length];
  const q2 = list2[s.q[1] % list2.length];
  const pkg = packageById(s.pkg) ?? packageById(DEFAULT_PACKAGE)!;
  const firstName = s.name.trim().split(/\s+/)[0] || "";

  const set = <K extends keyof State>(k: K, v: State[K]) => {
    if (!startedRef.current && k !== "website") {
      startedRef.current = true;
      track("form_start", { polje: k });
    }
    setS((x) => ({ ...x, [k]: v }));
    setErr("");
  };

  // Back from the payment page restores this page from cache: drop the overlay.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setRedirect(null);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // Pricing cards and samples pre-select through a window event; ad links use ?prigoda=.
  useEffect(() => {
    const onPreselect = (e: Event) => {
      const d = (e as CustomEvent<PreselectDetail>).detail;
      setDone(null);
      setS((x) => ({
        ...x,
        ...(d.package && { pkg: d.package }),
        ...(!d.package && d.video && x.pkg === "mini" && { pkg: DEFAULT_PACKAGE }),
        ...(d.occasion && { occasion: d.occasion }),
        ...(d.musicStyle && { style: d.musicStyle }),
        ...(d.who && { who: d.who }),
      }));
    };
    window.addEventListener(PRESELECT_EVENT, onPreselect);
    const slug = new URLSearchParams(window.location.search).get(PRIGODA_PARAM)?.toLowerCase();
    const preset = slug ? prigodaPresets[slug] : undefined;
    let t = 0;
    if (preset) {
      window.dispatchEvent(new CustomEvent<PreselectDetail>(PRESELECT_EVENT, { detail: preset }));
      t = window.setTimeout(() => document.getElementById("narudzba")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    }
    return () => {
      window.removeEventListener(PRESELECT_EVENT, onPreselect);
      window.clearTimeout(t);
    };
  }, []);

  // Our statistics + Meta "ViewContent" when the order section scrolls into view.
  useEffect(() => {
    const el = document.getElementById("narudzba");
    if (!el || !("IntersectionObserver" in window)) return;
    let seen = false;
    let viewed = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (viewed || !entries.some((e) => e.isIntersecting)) return;
        if (!seen) {
          seen = true;
          track("form_view");
        }
        if (!trackingAllowed()) return;
        viewed = true;
        trackEvent("ViewContent", { content_name: "Narudžba pjesme", content_type: "product", content_ids: ["pjesma"], currency: "EUR" }, { capi: true });
        io.disconnect();
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    const recheck = () => {
      if (viewed) return;
      io.unobserve(el);
      io.observe(el);
    };
    window.addEventListener(CONSENT_EVENT, recheck);
    return () => {
      io.disconnect();
      window.removeEventListener(CONSENT_EVENT, recheck);
    };
  }, []);

  /** New screen: its question at the top of the viewport (below the sticky navbar), cursor in its field. */
  const focusTop = () =>
    requestAnimationFrame(() => {
      const card = cardRef.current;
      if (!card) return;
      card.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
      const top = card.getBoundingClientRect().top;
      if (top < 72 || top > window.innerHeight * 0.4) window.scrollTo({ top: window.scrollY + top - 88, behavior: "smooth" });
    });

  /** What blocks leaving the current screen, in plain words (empty = fine). */
  const blocker = (n: number) => {
    if (n === 1 && !s.name.trim()) return invite ? "Upiši ime slavljenika." : "Upiši ime osobe za koju je pjesma.";
    if (n === 3 && s.a1.trim().length < 2) return "Napiši barem par riječi. Ne mora biti lijepo, sitnice su najbolje.";
    if (n === 6 && !EMAIL_RE.test(s.email.trim())) return "Upiši ispravnu e-mail adresu.";
    return "";
  };

  /** Shows a blocker and brings the field it is about into view (the sticky bar can cover it). */
  const block = (msg: string) => {
    setErr(msg);
    requestAnimationFrame(() => {
      const el = cardRef.current?.querySelector<HTMLElement>("[data-autofocus]");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    });
  };

  const next = () => {
    const b = blocker(scr(step));
    if (b) return block(b);
    track("form_step", { korak: step + 1 });
    setStep((n) => Math.min(STEPS, n + 1));
    setErr("");
    focusTop();
  };
  const back = () => {
    setStep((n) => Math.max(1, n - 1));
    setErr("");
    focusTop();
  };

  const story = () =>
    [
      s.who.trim() ? `${invite ? "Proslava" : "Za"}: ${s.who.trim()}` : "",
      s.voice && s.voice !== "Svejedno" ? `Glas: ${s.voice}` : "",
      `${q1}\n${s.a1.trim()}`,
      s.a2.trim() ? `${q2}\n${s.a2.trim()}` : "",
      s.mention.trim() ? `Spomenuti još: ${s.mention.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 3000);

  const submit = async (flow: "preview" | "pay") => {
    const b = blocker(6);
    if (b) return block(b);
    const order: OrderPayload = {
      package: s.pkg,
      video: pkg.video,
      express: pkg.express,
      occasion: s.occasion.trim(),
      recipientName: s.name.trim(),
      musicStyle: s.style.trim(),
      storyDetails: story(),
      eventDate: s.date || undefined,
      customerName: s.customerName.trim(),
      customerEmail: s.email.trim(),
      customerPhone: s.phone.trim() || undefined,
      website: s.website,
    };
    const fields = validateOrder(order);
    const first = Object.values(fields).find(Boolean);
    if (first) return setErr(first);

    setSending(flow);
    setErr("");
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, flow, attribution: getAttribution(), fbc: trackingAllowed() ? currentFbc() : undefined }),
      });
      const data = (await res.json()) as OrderResponse;
      if (!data.ok) return setErr(data.error + (data.fields ? ` ${Object.values(data.fields).filter(Boolean).join(" ")}` : ""));
      if (data.total > 0 && !data.test) {
        // Same event ids as the server's Conversions API copies, so Meta counts each once.
        const params = { value: data.total, currency: "EUR", content_type: "product", content_ids: [s.pkg], content_category: occasionCategory(s.occasion), num_items: 1 };
        trackEvent("InitiateCheckout", params, { eventId: orderEventId("ic", data.orderId) });
        trackEvent("Lead", params, { eventId: orderEventId("lead", data.orderId) });
      }
      if (data.preview && data.previewPage) {
        setRedirect({ url: data.previewPage, total: 0, online: true });
        window.location.assign(data.previewPage);
        return;
      }
      if (data.preview) {
        setDone({ orderId: data.orderId, email: order.customerEmail, emailed: data.emailed, preview: true });
        focusTop();
        return;
      }
      if (data.total > 0) savePending({ orderId: data.orderId, total: data.total, payLink: data.payLink });
      if (data.payUrl && data.total > 0) {
        const online = data.provider === "stripe" || data.provider === "paypal";
        setRedirect({ url: data.payUrl, total: data.total, online });
        window.setTimeout(() => window.location.assign(data.payUrl!), online ? 900 : 2800);
        return;
      }
      setDone({ orderId: data.orderId, email: order.customerEmail, emailed: data.emailed, preview: false });
    } catch {
      setErr(`Veza nije uspjela. Pokušaj ponovno ili nam piši na ${siteConfig.ownerEmail}.`);
    } finally {
      setSending(null);
    }
  };

  const restart = () => {
    setS(initial());
    setStep(1);
    setDone(null);
    focusTop();
  };

  const soon = !!s.date && (s.date === isoDay(0) || s.date === isoDay(1));
  const quote = testimonials.find((t) => t.occasion) ?? testimonials[0];
  const reassure = (
    <div className="rounded-2xl border border-amber/60 bg-amber-soft/50 p-4 text-sm">
      <p className="font-semibold">Ne moraš lijepo pisati. Dovoljno je par istinitih sitnica, od njih nastaju stihovi.</p>
      {quote && (
        <p className="mt-1.5 text-ink-soft">
          „{quote.text}“ <span className="whitespace-nowrap">· {quote.name ?? "Kupac"}</span>
        </p>
      )}
    </div>
  );

  return (
    <section id="narudzba" className="bg-cream-2 py-12 md:py-28">
      {redirect && <RedirectOverlay {...redirect} />}
      <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          {previewOn && (
            <span className="mb-4 inline-flex -rotate-2 items-center gap-1.5 rounded-full bg-amber px-3 py-1 text-sm font-extrabold uppercase tracking-wide text-ink">
              <Headphones className="size-4" aria-hidden="true" /> 100 % besplatan pregled
            </span>
          )}
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{heading}</h2>
          <p className="mt-3 text-lg leading-relaxed text-ink-soft">
            {autoOn
              ? `Odgovori na par pitanja (2 minute) i odmah poslušaj prvih ${siteConfig.preview.seconds} sekundi svoje pjesme, besplatno. Plaćaš tek ako ti se svidi.`
              : previewOn
              ? `Odgovori na par pitanja (2 minute). Prvih ${siteConfig.preview.seconds} sekundi pjesme šaljemo ti besplatno, a plaćaš tek ako ti se svidi.`
              : "Odgovori na par pitanja (2 minute) i plati. Narudžba je potvrđena čim plaćanje prođe."}
          </p>
          <ul className="mt-6 hidden space-y-3 text-ink-soft lg:block">
            {[
              ...(previewOn
                ? [
                    { icon: Headphones, text: autoOn ? `Pregled slušaš ${siteConfig.preview.eta}, na ovoj stranici` : `Besplatan pregled stiže ${siteConfig.preview.eta}` },
                    { icon: Check, text: "Plaćaš tek kad čuješ pjesmu" },
                  ]
                : [{ icon: Check, text: "Bez registracije" }]),
              { icon: HeartHandshake, text: `${siteConfig.guarantee.title}` },
              { icon: Zap, text: autoOn ? "Cijela pjesma stiže par minuta nakon plaćanja" : `Pjesma + video gotovi ${siteConfig.delivery.express} od plaćanja` },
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

        <div ref={cardRef} id="narudzba-forma" className="scroll-mt-24 rounded-3xl border border-line bg-white shadow-[0_20px_50px_-25px_rgba(27,21,18,0.35)]">
          {done ? (
            <Sent done={done} name={firstName} preview={done.preview} onRestart={restart} />
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (step < STEPS) next();
                else void submit(previewOn ? "preview" : "pay");
              }}
            >
              <div className="px-5 pt-6 sm:px-8 sm:pt-8">
                <div className="flex items-center justify-between text-xs font-semibold text-ink-soft">
                  <span>
                    Korak {step} od {STEPS}
                  </span>
                  <span>{Math.round(((step - 1) / STEPS) * 100)}% gotovo</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-2" aria-hidden="true">
                  <div className="h-full rounded-full bg-coral transition-[width] duration-500" style={{ width: `${((step - 1) / STEPS) * 100 + 4}%` }} />
                </div>
              </div>

              <div key={step} className="min-h-[26rem] animate-rise space-y-5 px-5 pb-6 pt-6 sm:px-8">
                {step === 1 && (
                  <>
                    <Title sub={invite ? "Složit ćemo pozivnicu koju gosti neće preskočiti." : "Krenimo od osnova."}>
                      {invite ? "Čija je proslava?" : "Za koga je pjesma?"}
                    </Title>
                    <Text
                      label={invite ? "Koja je proslava?" : "Tko ti je ta osoba?"}
                      value={s.who}
                      onChange={(v) => set("who", v)}
                      placeholder={invite ? "npr. krštenje, ili 18. rođendan" : "npr. mama, ili najbolja prijateljica"}
                      max={60}
                    />
                    <Text
                      label={invite ? "Ime slavljenika (ili oba imena)" : "Kako se zove?"}
                      hint="Ako se ime čita neobično, napiši kako se izgovara."
                      value={s.name}
                      onChange={(v) => set("name", v)}
                      placeholder={invite ? "npr. Lana, ili Ana i Marko" : "npr. Ana, baka Mara, Ivan"}
                      max={80}
                      autoFocus
                    />
                  </>
                )}

                {scr(step) === 2 && (
                  <>
                    <Title sub="Sve je neobavezno. Ako ne odabereš, biramo ono što najbolje paše.">Kakva pjesma?</Title>
                    <Options
                      label="Povod"
                      options={topOccasions}
                      other="npr. svadba, krštenje, odlazak u mirovinu"
                      value={s.occasion}
                      onChange={(v) => {
                        // An invitation landing page keeps its package; elsewhere it follows what is typed.
                        if (isInvite(v)) set("pkg", "pozivnica");
                        else if (isInvite(s.occasion) && defaultPackage !== "pozivnica") set("pkg", defaultPackage ?? DEFAULT_PACKAGE);
                        set("occasion", v);
                      }}
                    />
                    <Options label="Stil glazbe" options={topStyles} other="npr. rock, tamburaši, dječja pjesmica" value={s.style} onChange={(v) => set("style", v)} />
                    <Options label="Glas" options={[...VOICES]} value={s.voice} onChange={(v) => set("voice", v)} />
                  </>
                )}

                {scr(step) === 3 && (
                  <>
                    <Title>{q1}</Title>
                    {list1.length > 1 && <Shuffle onClick={() => set("q", [s.q[0] + 1, s.q[1]])} />}
                    {reassure}
                    <Area value={s.a1} onChange={(v) => set("a1", v)} placeholder="Može par riječi, može cijela priča." autoFocus />
                    {invite && (
                      <Text label="Datum proslave" type="date" value={s.date} onChange={(v) => set("date", v)} min={isoDay(0)} />
                    )}
                  </>
                )}

                {scr(step) === 4 && (
                  <>
                    <Title sub="Neobavezno, ali jedna sitnica više čini pjesmu još osobnijom.">{q2}</Title>
                    {list2.length > 1 && <Shuffle onClick={() => set("q", [s.q[0], s.q[1] + 1])} />}
                    <Area value={s.a2} onChange={(v) => set("a2", v)} placeholder="Npr. nadimak, omiljeno jelo, ime ljubimca." autoFocus />
                    {!invite && (
                      <Text
                        label="Da spomenemo još nekoga?"
                        hint="Ime i tko je to"
                        value={s.mention}
                        onChange={(v) => set("mention", v)}
                        placeholder={`npr. Luka, ${p.pick("njezin", "njegov", "njihov")} unuk; Rex, pas`}
                        max={200}
                      />
                    )}
                    {autoOn && !invite && (
                      <Text label="Kada je proslava? (neobavezno)" type="date" value={s.date} onChange={(v) => set("date", v)} min={isoDay(0)} />
                    )}
                  </>
                )}

                {scr(step) === 5 && (
                  <>
                    <Title sub={previewOn ? "Ništa ne plaćaš sada. Cijenu platiš tek kad čuješ pregled." : undefined}>Odaberi paket</Title>
                    <PackagePicker value={s.pkg} onChange={(id) => set("pkg", id)} hideLegend />
                    {!invite && (
                      <Text label="Kada je proslava? (neobavezno)" type="date" value={s.date} onChange={(v) => set("date", v)} min={isoDay(0)} />
                    )}
                    {soon && !pkg.express && (
                      <div className="flex flex-col gap-3 rounded-2xl bg-amber-soft p-4 text-sm sm:flex-row sm:items-center" role="status">
                        <p className="flex-1">
                          <b>Proslava je uskoro!</b> {pkg.name} stiže za {pkg.delivery}. Pjesma + video ({formatPrice(packageById("standard")!.price)}) je gotova isti dan.
                        </p>
                        <button type="button" onClick={() => set("pkg", "standard")} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-ink px-4 font-semibold text-white">
                          <Zap className="size-4" /> Uzmi Pjesma + video
                        </button>
                      </div>
                    )}
                  </>
                )}

                {scr(step) === 6 && (
                  <>
                    <Title
                      sub={
                        autoOn
                          ? "Još samo tvoj e-mail. Pregled slušaš odmah na sljedećoj stranici, a šaljemo ti ga i na mail."
                          : previewOn
                            ? "Još samo kamo da ti pošaljemo besplatan pregled pjesme."
                            : "Još samo kamo da pošaljemo gotovu pjesmu."
                      }
                    >
                      Gotovo!
                    </Title>
                    <Text
                      label="Tvoj e-mail"
                      hint={previewOn ? "Ovdje stiže besplatan pregled" : "Ovdje stiže gotova pjesma"}
                      type="email"
                      value={s.email}
                      onChange={(v) => set("email", v)}
                      placeholder="ime@gmail.com"
                      autoComplete="email"
                      autoFocus
                    />
                    {contact || s.customerName || s.phone ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Text label="Tvoje ime (neobavezno)" value={s.customerName} onChange={(v) => set("customerName", v)} autoComplete="name" max={80} />
                        <Text label="Mobitel (neobavezno)" type="tel" value={s.phone} onChange={(v) => set("phone", v)} placeholder="091 234 5678" autoComplete="tel" />
                      </div>
                    ) : (
                      <button type="button" onClick={() => setContact(true)} className="-mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-coral-dark underline underline-offset-4">
                        <Plus className="size-4" /> Dodaj ime i mobitel (neobavezno)
                      </button>
                    )}
                    <ul className="space-y-1.5 text-sm">
                      {(previewOn
                        ? [`Prvih ${siteConfig.preview.seconds} sekundi čuješ besplatno, prije plaćanja`, autoOn ? `Pregled slušaš odmah, ${siteConfig.preview.eta}` : `Pregled stiže ${siteConfig.preview.eta}`, siteConfig.guarantee.title]
                        : ["Bez registracije", siteConfig.guarantee.title]
                      ).map((x) => (
                        <li key={x} className="flex items-start gap-2">
                          <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {x}
                        </li>
                      ))}
                    </ul>
                    <p className="rounded-xl bg-cream px-3 py-2 text-xs text-ink-soft">
                      <b className="text-ink">Pjesma za:</b> {s.name || "?"}
                      {s.who && ` (${s.who})`}
                      {s.occasion && ` · ${s.occasion}`}
                      {s.style && ` · ${s.style}`}
                      {s.voice && s.voice !== "Svejedno" && ` · ${s.voice.toLowerCase()}`}
                      {!autoOn && ` · ${pkg.name} ${formatPrice(pkg.price)}`}
                    </p>
                    <p className="text-xs leading-relaxed text-ink-soft">
                      Podatke koristimo samo za izradu i isporuku pjesme.{" "}
                      <a href="/privatnost" className="underline underline-offset-2">
                        Privatnost
                      </a>
                    </p>
                  </>
                )}

                {/* Honeypot: hidden from people, bots fill it in. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
                  <label>
                    Web stranica
                    <input tabIndex={-1} autoComplete="off" name="website" value={s.website} onChange={(e) => set("website", e.target.value)} />
                  </label>
                </div>
              </div>

              <div className="sticky bottom-0 z-10 rounded-b-3xl border-t border-line bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
                {err && (
                  <p role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
                    {err}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={back}
                      aria-label="Natrag"
                      className={`inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line font-semibold hover:border-ink/30 ${
                        step === STEPS ? "w-12 sm:w-auto sm:px-4" : "px-4"
                      }`}
                    >
                      <ArrowLeft className="size-4" /> <span className={step === STEPS ? "hidden sm:inline" : ""}>Natrag</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!!sending}
                    className="ml-auto inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-coral px-6 text-base font-semibold text-white shadow-[0_8px_20px_-8px_var(--color-coral)] hover:bg-coral-dark disabled:opacity-70 sm:flex-none sm:px-8"
                  >
                    {sending === "preview" || (sending === "pay" && !previewOn) ? (
                      <>
                        <Loader2 className="size-5 animate-spin" /> Šaljem…
                      </>
                    ) : step < STEPS ? (
                      <>
                        Dalje <ArrowRight className="size-5" />
                      </>
                    ) : previewOn ? (
                      <>
                        <Headphones className="size-5 shrink-0" />
                        <span className="whitespace-nowrap sm:hidden">{autoOn ? "Poslušaj besplatno" : "Pošalji mi pregled"}</span>
                        <span className="hidden whitespace-nowrap sm:inline">{autoOn ? "Poslušaj svoju pjesmu besplatno" : "Pošalji mi besplatan pregled"}</span>
                      </>
                    ) : (
                      <>
                        Naruči i plati {formatPrice(pkg.price)} <ArrowRight className="size-5" />
                      </>
                    )}
                  </button>
                </div>
                {step === STEPS && previewOn && (
                  <p className="mt-3 text-center text-sm font-medium text-ink-soft">Ne trebaš karticu i ništa ne plaćaš sada.</p>
                )}
                {step === STEPS && previewOn && !autoOn && (
                  <p className="mt-3 text-center text-sm text-ink-soft">
                    Žuri ti se?{" "}
                    <button type="button" disabled={!!sending} onClick={() => void submit("pay")} className="font-semibold text-ink underline underline-offset-2">
                      {sending === "pay" ? "Otvaram plaćanje…" : `Preskoči pregled i plati odmah (${formatPrice(pkg.price)})`}
                    </button>
                  </p>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        Korak {step} od {STEPS}
      </span>
    </section>
  );
}

/* ───────────────────────── pieces ───────────────────────── */

function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div>
      <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-balance sm:text-3xl">{children}</h3>
      {sub && <p className="mt-2 text-ink-soft">{sub}</p>}
    </div>
  );
}

function Shuffle({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-coral-dark underline underline-offset-4">
      <RefreshCw className="size-3.5" /> Pitaj me nešto drugo
    </button>
  );
}

/** One choice per row. With `other`, the last row is "Ostalo", which opens a field for the buyer's own words. */
function Options({ label, options, other, value, onChange }: { label: string; options: string[]; other?: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const listed = options.includes(value);
  const custom = !!other && !listed && (open || !!value);
  const row = (text: string, on: boolean, onClick: () => void) => (
    <button key={text} type="button" aria-pressed={on} onClick={onClick} className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-base transition ${on ? "bg-cream font-semibold" : "hover:bg-cream/50"}`}>
      {text}
      <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-coral bg-coral text-white" : "border-line"}`}>{on && <Check className="size-3" strokeWidth={4} />}</span>
    </button>
  );
  return (
    <fieldset>
      <legend className="mb-2 font-display text-base font-bold">{label}</legend>
      <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
        {/* Tapping the picked row again clears it (everything here is optional). */}
        {options.map((o) =>
          row(o, value === o, () => {
            setOpen(false);
            onChange(value === o ? "" : o);
          }),
        )}
        {other &&
          row("Ostalo", custom, () => {
            setOpen(!custom);
            onChange("");
          })}
        {custom && (
          <div className="bg-cream p-3">
            <input
              // Opened by a tap: straight to typing. Pre-filled from an ad link: leave the page where it is.
              autoFocus={open}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={other}
              maxLength={60}
              autoComplete="off"
              aria-label={`${label}, tvojim riječima`}
              className={`${inputCls} bg-white`}
            />
          </div>
        )}
      </div>
    </fieldset>
  );
}

const inputCls =
  "block w-full min-h-12 rounded-xl border border-line bg-cream/40 px-4 text-base outline-none transition placeholder:text-ink-soft/50 focus:border-coral focus:bg-white focus:ring-4 focus:ring-coral/15";

function Text(props: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  max?: number;
  min?: string;
  autoComplete?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
        <span className="font-display text-base font-bold">{props.label}</span>
        {props.hint && <span className="text-xs text-ink-soft sm:text-right">{props.hint}</span>}
      </label>
      <input
        id={id}
        type={props.type ?? "text"}
        inputMode={props.type === "email" ? "email" : props.type === "tel" ? "tel" : undefined}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        maxLength={props.max}
        min={props.min}
        autoComplete={props.autoComplete ?? "off"}
        data-autofocus={props.autoFocus || undefined}
        className={inputCls}
      />
    </div>
  );
}

function Area({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={5}
      maxLength={1200}
      placeholder={placeholder}
      aria-label="Tvoj odgovor"
      data-autofocus={autoFocus || undefined}
      className={`${inputCls} min-h-32 resize-y py-3 leading-relaxed`}
    />
  );
}

function Sent({ done, name, preview, onRestart }: { done: Done; name: string; preview: boolean; onRestart: () => void }) {
  return (
    <div className="animate-rise p-6 sm:p-8" role="status" aria-live="polite">
      <CheckCircle2 className="size-12 text-emerald-600" />
      <h3 className="mt-4 font-display text-3xl font-extrabold tracking-tight">{preview ? "Krećemo s pisanjem!" : "Narudžba je spremljena"}</h3>
      {preview ? (
        <>
          <p className="mt-3 text-lg leading-relaxed text-ink-soft">
            Prvih {siteConfig.preview.seconds} sekundi {name ? <>pjesme (<b className="text-ink">{name}</b>)</> : "tvoje pjesme"} stiže na <b className="text-ink">{done.email}</b>{" "}
            {siteConfig.preview.manualEta} ({siteConfig.preview.hours}).
          </p>
          <ol className="mt-6 space-y-3">
            {[
              "Poslušaš pregled na svom mobitelu.",
              "Sviđa ti se? Platiš jednim klikom i cijela pjesma stiže na mail.",
              "Pjesma ti stiže na isti e-mail, spremna za slanje.",
            ].map((t, i) => (
              <li key={t} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-coral font-bold text-white">{i + 1}</span>
                <span className="pt-0.5">{t}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-ink-soft">
            {done.emailed ? "Potvrdu smo ti poslali i na e-mail. Ne vidiš je? Provjeri Promocije ili Spam." : `Broj narudžbe: ${done.orderId}.`} Sjetio/la si se još nečega? Odgovori na
            taj mail ili piši na {siteConfig.ownerEmail}.
          </p>
        </>
      ) : (
        <p className="mt-3 text-ink-soft">
          Narudžba {done.orderId} je spremljena. Javit ćemo ti se na {done.email}.
        </p>
      )}
      <button type="button" onClick={onRestart} className="mt-6 min-h-11 text-sm font-semibold text-coral underline-offset-4 hover:underline">
        Naruči još jednu pjesmu
      </button>
    </div>
  );
}

/** Full-screen "taking you to payment" step between the wizard and the payment page. */
function RedirectOverlay({ url, total, online }: { url: string; total: number; online: boolean }) {
  return (
    <div role="alertdialog" aria-live="assertive" className="fixed inset-0 z-[60] flex animate-rise items-center justify-center bg-ink/90 p-6 text-center text-white backdrop-blur-sm">
      <div className="max-w-sm">
        <Loader2 className="mx-auto size-8 animate-spin text-coral" />
        {total === 0 ? (
          <p className="mt-5 font-display text-3xl font-extrabold tracking-tight">Krećemo s tvojom pjesmom…</p>
        ) : (
          <>
            <p className="mt-5 text-lg text-white/80">{online ? "Otvaramo sigurno plaćanje" : "Otvaramo plaćanje. Na Revolut stranici upiši"}</p>
            <p className="font-display text-6xl font-extrabold tracking-tight">{formatPrice(total)}</p>
          </>
        )}
        {!online && <p className="mt-3 text-sm text-white/60">Opis s brojem narudžbe već je upisan, nemoj ga brisati. {recipientLine()}</p>}
        <a href={url} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-coral px-6 font-semibold hover:bg-coral-dark">
          {total === 0 ? "Nastavi" : "Nastavi na plaćanje"} <ArrowRight className="size-5" />
        </a>
      </div>
    </div>
  );
}
