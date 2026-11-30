import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { SampleShowcase } from "@/components/SampleShowcase";
import { HowItWorks } from "@/components/HowItWorks";
import { OrderConfigurator } from "@/components/OrderConfigurator";
import { CtaSection } from "@/components/CtaSection";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <SampleShowcase />
        <HowItWorks />
        <OrderConfigurator />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
