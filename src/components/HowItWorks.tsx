import { Mail, PencilLine, Sparkles } from "lucide-react";
import { siteConfig } from "@/config/site";

const steps = [
  {
    icon: PencilLine,
    title: siteConfig.orderMode === "manual" ? "Uplati i pošalji par riječi (2 min)" : "Upiši ime i par riječi (1 min)",
    text:
      siteConfig.orderMode === "manual"
        ? "Odabereš paket, uplatiš iznos i pošalješ nam mail: za koga je pjesma i par riječi o toj osobi."
        : "Za koga je pjesma i par riječi o njima. Želiš li video ili hitnu izradu, odabereš jednim klikom.",
  },
  {
    icon: Sparkles,
    title: "Mi slažemo pjesmu",
    text: "Pišemo tekst na hrvatskom s tvojim detaljima, slažemo glazbu u stilu koji si odabrao/la i po želji radimo animirani video.",
  },
  {
    icon: Mail,
    title: "Stiže na tvoj e-mail",
    text: `Za ${siteConfig.delivery.standard} (ili ${siteConfig.delivery.express} uz hitnu izradu) dobivaš gotov MP3/MP4, spreman za puštanje na fešti ili slanje na WhatsApp.`,
  },
];

export function HowItWorks() {
  return (
    <section id="kako-radi" className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
            Od ideje do gotove pjesme u tri koraka
          </h2>
        </div>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-3xl border border-line bg-white/70 p-6">
              <span className="absolute right-6 top-5 font-display text-5xl font-extrabold text-cream-2">{i + 1}</span>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-soft text-coral-dark">
                <s.icon className="size-6" />
              </span>
              <h3 className="mt-5 font-display text-xl font-bold">
                {i + 1}. {s.title}
              </h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
