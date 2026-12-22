import { ArrowRight, Headphones, HeartHandshake, Zap } from "lucide-react";
import { siteConfig } from "@/config/site";

/** "Nothing to lose" block before the FAQ: free preview, fast delivery, money back. */
export function Guarantee() {
  const g = siteConfig.guarantee;
  const pv = siteConfig.preview;
  const items = [
    ...(pv.enabled
      ? [{ icon: Headphones, title: "Prvo poslušaš", text: `Prvih ${pv.seconds} sekundi pjesme šaljemo besplatno. Plaćaš tek ako ti se svidi.` }]
      : []),
    { icon: Zap, title: "Stiže za par minuta", text: "Platiš i cijela pjesma ti stiže na e-mail par minuta kasnije, kao nastavak pregleda." },
    { icon: HeartHandshake, title: g.title, text: `Ako ih pjesma ne dirne, javi nam se unutar ${g.days} dana od isporuke i vraćamo cijeli iznos.` },
  ];
  return (
    <section id="jamstvo" className="py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-[2rem] bg-ink px-6 py-10 text-white sm:px-10 md:py-14">
          <h2 className="max-w-2xl font-display text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
            Još razmišljaš? <span className="text-coral">Ne riskiraš ništa.</span>
          </h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {items.map((it) => (
              <li key={it.title} className="rounded-2xl bg-white/[0.06] p-5">
                <it.icon className="size-7 text-coral" aria-hidden="true" />
                <p className="mt-3 font-display text-lg font-bold">{it.title}</p>
                <p className="mt-1 leading-relaxed text-white/70">{it.text}</p>
              </li>
            ))}
          </ul>
          <a
            href="#narudzba-forma"
            className="group mt-8 inline-flex min-h-13 items-center gap-2 rounded-full bg-coral px-7 font-semibold hover:bg-coral-dark"
          >
            {pv.enabled ? "Poslušaj besplatno" : "Složi svoju pjesmu"}
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
