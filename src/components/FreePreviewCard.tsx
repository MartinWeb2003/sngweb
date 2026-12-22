import { Headphones, PencilLine, ThumbsUp } from "lucide-react";
import { saleOn, siteConfig } from "@/config/site";

/**
 * Hero card while prices are kept for the preview page: the free preview in three steps, with a "besplatno"
 * sticker. Same look as the price card it replaces (dashed coral border, amber sticker).
 */
export function FreePreviewCard({ className = "" }: { className?: string }) {
  const pv = siteConfig.preview;
  const steps = [
    { icon: PencilLine, title: "Odgovoriš na par pitanja", text: "2 minute, bez registracije" },
    { icon: Headphones, title: `Poslušaš svoju pjesmu, ${pv.eta}`, text: `Prvih ${pv.seconds} sekundi, s imenom u refrenu` },
    { icon: ThumbsUp, title: "Platiš samo ako ti se svidi", text: "Ako ne, ništa ne duguješ" },
  ];
  return (
    <div className={`relative max-w-md ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -right-1 -top-7 z-10 flex size-[5.6rem] sm:-right-4 animate-wobble flex-col items-center justify-center rounded-full bg-amber text-ink shadow-[0_6px_0_rgba(27,21,18,0.15)] ring-4 ring-cream"
      >
        <span className="text-[9px] font-bold uppercase tracking-wider">pregled</span>
        <span className="font-display text-[12px] font-extrabold uppercase leading-none tracking-tight">besplatno</span>
      </div>

      <div className="overflow-hidden rounded-3xl border-2 border-dashed border-coral bg-white shadow-[0_18px_40px_-22px_rgba(239,90,60,0.6)]">
        <div className="flex items-center gap-2 bg-coral py-2 pl-5 pr-20 text-xs font-bold uppercase tracking-[0.14em] text-white">
          <Headphones className="size-4 shrink-0" aria-hidden="true" /> Prvo slušaš, onda odlučiš
        </div>
        <ol className="divide-y divide-line px-5">
          {steps.map((s, i) => (
            <li key={s.title} className="flex items-center gap-3 py-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-coral/10 text-coral">
                <s.icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  <span className="text-coral">{i + 1}.</span> {s.title}
                </span>
                <span className="block text-xs text-ink-soft">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="bg-cream-2 px-5 py-2.5 text-center text-sm font-semibold">Ne trebaš karticu. Bez obveze.</p>
        {saleOn() && (
          <p className="bg-night px-5 py-2 text-center text-sm font-semibold text-white">
            🎄 <span className="text-amber">{siteConfig.sale.name}</span> do {siteConfig.sale.endsLabel}
          </p>
        )}
      </div>
    </div>
  );
}
