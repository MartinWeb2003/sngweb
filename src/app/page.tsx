import { Testimonials } from "@/components/Testimonials";
import { paymentProvider } from "@/lib/checkout";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ProductShowcase } from "@/components/ProductShowcase";
import { HowItWorks } from "@/components/HowItWorks";
import { Pricing } from "@/components/Pricing";
import { OrderWizard } from "@/components/OrderWizard";
import { OrderGuide } from "@/components/OrderGuide";
import { showPrices, siteConfig } from "@/config/site";
import { CtaSection } from "@/components/CtaSection";
import { Faq } from "@/components/Faq";
import { Guarantee } from "@/components/Guarantee";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <ProductShowcase />
        <HowItWorks />
        {showPrices() && <Pricing />}
        <Testimonials />
        {siteConfig.orderMode === "form" ? <OrderWizard checkout={paymentProvider()} /> : <OrderGuide />}
        <Guarantee />
        <Faq />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
