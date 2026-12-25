import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Avatar, displayName, Stars } from "@/components/TestimonialCard";
import { testimonials } from "@/config/testimonials";

export const metadata: Metadata = {
  title: "Recenzije kupaca",
  description: "Što kupci kažu o personaliziranim pjesmama i video čestitkama moja pjesma.",
  alternates: { canonical: "/recenzije" },
};

/** All reviews. The average with its star breakdown shows only once customers have given stars. */
export default function ReviewsPage() {
  if (testimonials.length === 0) notFound();
  const stars = testimonials.flatMap((t) => t.stars ?? []);
  const avg = stars.reduce((a, b) => a + b, 0) / stars.length;
  const share = (n: number) => stars.filter((s) => s === n).length / stars.length;

  return (
    <>
      <Navbar />
      <main className="bg-cream py-12 md:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Link href="/#recenzije" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft hover:text-ink">
            <ArrowLeft className="size-4" /> Natrag
          </Link>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Recenzije kupaca</h1>

          {stars.length > 0 && (
          <section className="mt-8 flex flex-col gap-6 rounded-3xl border border-line bg-white p-6 sm:flex-row sm:items-center sm:gap-10 sm:p-8">
            <div className="text-center sm:w-40 sm:shrink-0">
              <p className="font-display text-6xl font-extrabold tracking-tight">{avg.toFixed(1).replace(".", ",")}</p>
              <div className="mt-2 flex justify-center">
                <Stars n={Math.round(avg)} />
              </div>
              <p className="mt-1 text-sm text-ink-soft">prosječna ocjena</p>
            </div>
            <ul className="flex-1 space-y-2" aria-label="Raspodjela ocjena">
              {[5, 4, 3, 2, 1].map((n) => (
                <li key={n} className="flex items-center gap-3 text-sm">
                  <span className="flex w-6 items-center gap-0.5 font-semibold text-ink-soft">
                    {n}
                    <Star className="size-3 fill-current" aria-hidden="true" />
                  </span>
                  <span className="h-[10px] flex-1 overflow-hidden rounded-full bg-cream-2">
                    <span className="block h-full rounded-full bg-amber" style={{ width: `${share(n) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
          )}

          <ul className="mt-6 divide-y divide-line rounded-3xl border border-line bg-white">
            {testimonials.map((t, i) => (
              <li key={i} className="p-6 sm:p-7">
                <div className="flex items-center gap-3">
                  <Avatar name={t.name} className="size-10" />
                  <div>
                    <p className="font-semibold">{displayName(t)}</p>
                    {t.occasion && <p className="text-sm text-ink-soft">{t.occasion}</p>}
                  </div>
                </div>
                {t.stars && (
                  <div className="mt-3">
                    <Stars n={t.stars} className="size-4" />
                  </div>
                )}
                <p className="mt-2 leading-relaxed text-pretty">{t.text}</p>
              </li>
            ))}
          </ul>

          <div className="mt-10 rounded-3xl bg-ink p-8 text-center text-white">
            <p className="font-display text-2xl font-bold">Složi pjesmu za nekog svog</p>
            <Link
              href="/#narudzba"
              className="group mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-coral px-7 font-semibold hover:bg-coral-dark"
            >
              Naruči pjesmu <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
