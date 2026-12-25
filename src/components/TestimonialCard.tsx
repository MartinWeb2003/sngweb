import { Quote, Star, User } from "lucide-react";
import type { Testimonial } from "@/config/testimonials";

export function Stars({ n = 5, className = "size-5" }: { n?: number; className?: string }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${n} od 5 zvjezdica`}>
      {Array.from({ length: 5 }, (_, s) => (
        <Star key={s} className={`${className} ${s < n ? "fill-amber text-amber" : "fill-line text-line"}`} aria-hidden="true" />
      ))}
    </div>
  );
}

/** Name under a review; reviews without a name show as "Kupac". */
export const displayName = (t: Testimonial) => t.name?.trim() || "Kupac";

export function Avatar({ name, className = "size-9" }: { name?: string; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-coral font-display font-bold text-white ${className}`}>
      {name?.trim() ? name.trim().charAt(0).toUpperCase() : <User className="size-1/2" aria-hidden="true" />}
    </span>
  );
}

/** One review card: stars (only when the customer gave them), the customer's words, their name underneath like a quote's author. */
export function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <figure className="relative flex h-full flex-col rounded-3xl border border-line bg-white p-6 shadow-[0_14px_40px_-28px_rgba(27,21,18,0.35)]">
      <Quote className="absolute right-5 top-5 size-8 text-amber-soft" aria-hidden="true" />
      {t.stars && (
        <div className="mb-4">
          <Stars n={t.stars} />
        </div>
      )}
      <blockquote className="flex-1 pr-8 leading-relaxed text-ink text-pretty">„{t.text}”</blockquote>
      <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
        <Avatar name={t.name} />
        <span>
          <span className="block font-semibold">{displayName(t)}</span>
          {t.occasion && <span className="block text-sm text-ink-soft">{t.occasion}</span>}
        </span>
      </figcaption>
    </figure>
  );
}
