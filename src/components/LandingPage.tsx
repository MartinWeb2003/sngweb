import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { getLanding } from "@/config/landings";
import { Navbar } from "./Navbar";
import { Hero } from "./Hero";
import { SampleShowcase } from "./SampleShowcase";
import { HowItWorks } from "./HowItWorks";
import { OrderConfigurator } from "./OrderConfigurator";
import { CtaSection } from "./CtaSection";
import { Footer } from "./Footer";

export function landingMetadata(slug: string): Metadata {
  const l = getLanding(slug);
  return {
    title: l.metaTitle,
    description: l.metaDescription,
    keywords: l.keywords,
    alternates: { canonical: `/${l.slug}` },
    openGraph: { title: l.metaTitle, description: l.metaDescription, url: `/${l.slug}`, type: "website", locale: "hr_HR" },
  };
}

function highlight(text: string, part: string) {
  const i = text.indexOf(part);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <span className="text-coral">{part}</span>
      {text.slice(i + part.length)}
    </>
  );
}

/** Shared layout of the SEO landing pages: same conversion components, page-specific copy. */
export function LandingPage({ slug }: { slug: string }) {
  const l = getLanding(slug);
  return (
    <>
      <Navbar />
      <main>
        <Hero
          title={highlight(l.h1, l.h1Highlight)}
          subtitle={l.subtitle}
          poster={l.poster}
          posterAlt={l.posterAlt}
          bubbles={l.bubbles}
          bigTitle={false}
        />

        <section className="pb-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-[1.3fr_1fr]">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{l.intro.heading}</h2>
              {l.intro.paragraphs.map((p) => (
                <p key={p.slice(0, 24)} className="mt-4 text-lg leading-relaxed text-ink-soft">
                  {p}
                </p>
              ))}
            </div>
            <div className="rounded-3xl border border-line bg-white/70 p-6">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                <Sparkles className="size-5 text-coral" /> Ideje za narudžbu
              </h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {l.intro.ideas.map((idea) => (
                  <li key={idea} className="rounded-full bg-cream-2 px-3 py-1.5 text-sm font-medium">
                    {idea}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <SampleShowcase initialFilter={l.sampleFilter} />
        <HowItWorks />
        <OrderConfigurator defaultOccasion={l.defaultOccasion} defaultVideo={l.defaultVideo} />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
