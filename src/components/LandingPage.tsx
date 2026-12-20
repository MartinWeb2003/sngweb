import { Testimonials } from "./Testimonials";
import { paymentProvider } from "@/lib/checkout";
import type { Metadata } from "next";
import { getLanding } from "@/config/landings";
import { Navbar } from "./Navbar";
import { Hero } from "./Hero";
import { Pricing } from "./Pricing";
import { ProductShowcase } from "./ProductShowcase";
import { HowItWorks } from "./HowItWorks";
import { OrderWizard } from "./OrderWizard";
import { OrderGuide } from "./OrderGuide";
import { showPrices, siteConfig } from "@/config/site";
import { CtaSection } from "./CtaSection";
import { Faq } from "./Faq";
import { Guarantee } from "./Guarantee";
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
          video={l.poster.replace(/\.webp$/, ".mp4")}
          bigTitle={false}
        />

        <ProductShowcase highlight={l.product} />
        <HowItWorks />
        {showPrices() && <Pricing />}
        <Testimonials />
        {siteConfig.orderMode === "form" ? (
          <OrderWizard
            checkout={paymentProvider()}
            defaultOccasion={l.defaultOccasion}
            defaultPackage={l.product === "pozivnica" ? "pozivnica" : undefined}
            defaultVideo={l.defaultVideo}
          />
        ) : (
          <OrderGuide defaultOccasion={l.defaultOccasion} defaultVideo={l.defaultVideo} />
        )}
        <Guarantee />
        <Faq />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
