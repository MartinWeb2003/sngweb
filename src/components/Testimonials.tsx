import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { testimonials } from "@/config/testimonials";
import { FadeRows } from "./FadeRows";
import { TestimonialCard } from "./TestimonialCard";

/** Home-page reviews: first row in full, the second fading out, then a link to all reviews (/recenzije). */
export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <section id="recenzije" className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="max-w-2xl font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">Što kažu kupci</h2>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-soft">Poruke koje smo dobili nakon što je pjesma stigla.</p>
        <div className="mt-10">
          <FadeRows className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {testimonials.slice(0, 6).map((t, i) => (
              <li key={i}>
                <TestimonialCard t={t} />
              </li>
            ))}
          </FadeRows>
        </div>
        <div className="relative -mt-4 flex justify-center">
          <Link
            href="/recenzije"
            className="group inline-flex items-center gap-1.5 py-2 text-sm font-medium text-ink-soft/80 underline-offset-4 hover:text-ink hover:underline"
          >
            Pregledaj sve recenzije
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
