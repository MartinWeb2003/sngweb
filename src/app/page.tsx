import { paymentProvider } from "@/lib/checkout";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ProductShowcase } from "@/components/ProductShowcase";
import { HowItWorks } from "@/components/HowItWorks";
import { OrderConfigurator } from "@/components/OrderConfigurator";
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
        <OrderConfigurator checkout={paymentProvider()} />
        <Faq />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
