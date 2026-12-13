import { Quote, Star } from "lucide-react";
import { testimonials } from "@/config/testimonials";

/** Review cards: stars, the customer's words, their name underneath like a quote's author. */
export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <section id="recenzije" className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="max-w-2xl font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">Što kažu kupci</h2>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-soft">Poruke koje smo dobili nakon što je pjesma stigla.</p>
        <ul className="mt-10 columns-1 gap-5 sm:columns-2 lg:columns-3">
          {testimonials.map((t, i) => (
            <li key={i} className="mb-5 break-inside-avoid">
              <figure className="relative rounded-3xl border border-line bg-white p-6 shadow-[0_14px_40px_-28px_rgba(27,21,18,0.35)]">
                <Quote className="absolute right-5 top-5 size-8 text-amber-soft" aria-hidden="true" />
                <div className="flex gap-0.5" aria-label={`${t.stars ?? 5} od 5 zvjezdica`}>
                  {Array.from({ length: 5 }, (_, s) => (
                    <Star
                      key={s}
                      className={`size-5 ${s < (t.stars ?? 5) ? "fill-amber text-amber" : "fill-line text-line"}`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <blockquote className="mt-4 leading-relaxed text-ink text-pretty">„{t.text}”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-coral font-display font-bold text-white">
                    {t.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <span className="block font-semibold">— {t.name}</span>
                    {t.occasion && <span className="block text-sm text-ink-soft">{t.occasion}</span>}
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
