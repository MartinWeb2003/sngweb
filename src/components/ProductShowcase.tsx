"use client";

import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  BriefcaseBusiness,
  Cake,
  Check,
  Clock,
  Film,
  Gift,
  HeartHandshake,
  Heart,
  Music2,
  PartyPopper,
  type LucideIcon,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { SongPrice } from "./Price";
import { products, type Product, type ProductIcon, type ProductId } from "@/config/products";
import { preselect } from "@/lib/preselect";

const icons: Record<ProductIcon, LucideIcon> = {
  cake: Cake,
  party: PartyPopper,
  handshake: HeartHandshake,
  gift: Gift,
  heart: Heart,
  briefcase: BriefcaseBusiness,
};

interface Props {
  title?: string;
  intro?: string;
  /** Landing pages put their own occasion first. */
  highlight?: ProductId;
}

/** The occasions we write songs for, as option cards. */
export function ProductShowcase({
  title = "Pjesma za svaku prigodu",
  intro = "Svaka pjesma nastaje od nule, po tvojoj priči. Odaberi prigodu, a tekst, glazbu i video slažemo mi.",
  highlight,
}: Props) {
  // Phones show two options, the second fading out, until "Vidi sve" is tapped.
  const [expanded, setExpanded] = useState(false);
  const list = highlight ? [...products].sort((a, b) => Number(b.id === highlight) - Number(a.id === highlight)) : products;

  return (
    <section id="ponuda" className="relative overflow-hidden bg-night py-20 text-white md:py-28">
      <div aria-hidden="true" className="notes-drift pointer-events-none absolute inset-0 opacity-[0.035]" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h2>
            <p className="mt-4 text-lg leading-relaxed text-white/70">{intro}</p>
          </div>
          <p className="shrink-0 text-white/60">
            Sve od <span className="font-display text-2xl font-extrabold text-white"><SongPrice wasClassName="text-lg text-white/50" /></span>
          </p>
        </div>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => (
            <Card key={p.id} product={p} state={expanded || i === 0 ? "open" : i === 1 ? "fade" : "hidden"} />
          ))}
        </ul>

        {!expanded && (
          <div className="mt-2 flex items-center gap-4 sm:hidden">
            <span className="h-px flex-1 bg-white/15" />
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded="false"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-white/55 hover:text-white"
            >
              Vidi sve prigode <ChevronDown className="size-4" />
            </button>
            <span className="h-px flex-1 bg-white/15" />
          </div>
        )}

        <div className={`mt-5 flex-col items-start justify-between gap-5 rounded-3xl border-2 border-dashed ${expanded ? "flex" : "hidden sm:flex"} border-white/15 p-6 sm:flex-row sm:items-center sm:p-7`}>
          <div>
            <p className="font-display text-xl font-bold tracking-tight sm:text-2xl">I još mnogo drugih prigoda…</p>
            <p className="mt-1 text-white/65">Imendan, matura, rođenje bebe, oproštaj od kolege. Ako ima priču, ima i pjesmu.</p>
          </div>
          <button
            type="button"
            onClick={() => preselect({ occasion: "Ostalo" })}
            className="group/btn inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
          >
            Opiši svoju ideju <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-0.5" />
          </button>
        </div>

        <ul className="mt-10 grid gap-4 border-t border-white/10 pt-8 text-sm text-white/70 sm:grid-cols-3">
          <Feature icon={Music2} title="Pjesma u MP3" text="Originalan tekst i glazba, samo za vas." />
          <Feature icon={Film} title="Video u MP4" text="Animirani video 9:16, za WhatsApp, Viber i mreže." />
          <Feature
            icon={Clock}
            title={`Gotovo za ${siteConfig.delivery.standard}`}
            text={`Uz hitnu izradu ${siteConfig.delivery.express}, na tvoj e-mail.`}
          />
        </ul>
      </div>
    </section>
  );
}

/** On phones: "fade" cuts the card short and fades it out, "hidden" hides it. Tablets and up always show all. */
const cardState = {
  open: "flex",
  fade: "flex max-sm:pointer-events-none max-sm:max-h-56 max-sm:overflow-hidden max-sm:[mask-image:linear-gradient(to_bottom,#000_25%,transparent)]",
  hidden: "hidden sm:flex",
};

function Card({ product: p, state }: { product: Product; state: keyof typeof cardState }) {
  const Icon = icons[p.icon];
  return (
    <li className={`group ${cardState[state]} flex-col rounded-3xl bg-night-2 p-6 ring-1 ring-white/[0.07] transition hover:-translate-y-1 hover:ring-white/20 sm:p-7`}>
      <span className="flex size-12 items-center justify-center rounded-2xl bg-coral/15 text-coral transition group-hover:bg-coral group-hover:text-white">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-6 font-display text-xl font-bold tracking-tight sm:text-2xl">{p.title}</h3>
      <p className="mt-2 leading-relaxed text-white/65">{p.description}</p>
      <ul className="mt-5 space-y-2 text-sm text-white/85">
        {p.includes.map((x) => (
          <li key={x} className="flex items-center gap-2">
            <Check className="size-4 shrink-0 text-amber" aria-hidden="true" /> {x}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-7">
        <button
          type="button"
          onClick={() => preselect(p.preset)}
          className="group/btn inline-flex min-h-11 items-center gap-2 rounded-full bg-coral px-5 text-sm font-semibold text-white hover:bg-coral-dark"
        >
          Naruči <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-0.5" />
        </button>
      </div>
    </li>
  );
}

function Feature({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <li className="flex gap-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-amber" aria-hidden="true" />
      <span>
        <span className="block font-semibold text-white">{title}</span>
        {text}
      </span>
    </li>
  );
}
