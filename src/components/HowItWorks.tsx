import { Headphones, Mail, PencilLine, Sparkles } from "lucide-react";
import { siteConfig } from "@/config/site";

const pv = siteConfig.preview;

const previewSteps = [
  {
    icon: PencilLine,
    title: "Odgovoriš na par pitanja (2 min)",
    text: "Za koga je pjesma, kako se zove i jedna ili dvije sitnice o njima. Ne moraš lijepo pisati, od sitnica nastaju stihovi.",
  },
  {
    icon: Headphones,
    title: `Besplatno poslušaš prvih ${pv.seconds} s`,
    text: `Pregled pjesme stiže na tvoj e-mail ${pv.eta}. Ništa ne plaćaš unaprijed, a ispravke su besplatne.`,
  },
  {
    icon: Mail,
    title: "Sviđa ti se? Platiš i stiže cijela",
    text: `Platiš jednim klikom i gotov MP3 i video za WhatsApp stižu na e-mail, uz Pjesma + video već ${siteConfig.delivery.express}.`,
  },
];

const classicSteps = [
  {
    icon: PencilLine,
    title: siteConfig.orderMode === "manual" ? "Uplati i pošalji par riječi (2 min)" : "Upiši ime i par riječi (1 min)",
    text:
      siteConfig.orderMode === "manual"
        ? "Odabereš paket, uplatiš iznos i pošalješ nam mail: za koga je pjesma i par riječi o toj osobi."
        : "Odabereš paket, upišeš za koga je pjesma i par riječi o njima. Sve ostalo je uključeno u cijenu.",
  },
  {
    icon: Sparkles,
    title: "Mi slažemo pjesmu",
    text: "Pišemo tekst na hrvatskom s tvojim detaljima, slažemo glazbu u stilu koji si odabrao/la i po želji radimo animirani video.",
  },
  {
    icon: Mail,
    title: "Stiže na tvoj e-mail",
    text: "Uz paket Pjesma + video već isti dan dobivaš gotov MP3 i MP4, spreman za puštanje na fešti ili slanje na WhatsApp.",
  },
];

const steps = siteConfig.orderMode === "form" && pv.enabled ? previewSteps : classicSteps;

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
