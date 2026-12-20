import { Testimonials } from "@/components/Testimonials";
import { paymentProvider } from "@/lib/checkout";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ProductShowcase } from "@/components/ProductShowcase";
import { HowItWorks } from "@/components/HowItWorks";
import { Pricing } from "@/components/Pricing";
import { OrderConfigurator } from "@/components/OrderConfigurator";
import { OrderGuide } from "@/components/OrderGuide";
import { siteConfig } from "@/config/site";
import { CtaSection } from "@/components/CtaSection";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <ProductShowcase />
        <HowItWorks />
        <Pricing />
        <Testimonials />
        {siteConfig.orderMode === "form" ? <OrderConfigurator checkout={paymentProvider()} /> : <OrderGuide />}
        <Faq />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
