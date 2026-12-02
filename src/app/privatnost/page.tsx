import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Privatnost",
  description: `Kako ${siteConfig.brandName} koristi podatke iz narudžbe.`,
  alternates: { canonical: "/privatnost" },
};

const sections = [
  {
    h: "Što prikupljamo",
    p: "Podatke koje upišeš u narudžbu: e-mail, ime primatelja i priču za pjesmu, a po želji i svoje ime, broj mobitela, prigodu, stil i datum.",
  },
  {
    h: "Zašto",
    p: "Samo da bismo napravili i isporučili tvoju pjesmu i javili ti se oko uplate. Podatke ne prodajemo i ne dijelimo u marketinške svrhe.",
  },
  {
    h: "Plaćanje",
    p: "Plaćaš preko službene Revolut stranice. Podatke o kartici ne vidimo, od uplate vidimo samo ime, iznos i opis plaćanja.",
  },
  {
    h: "Koliko čuvamo",
    p: "Narudžbu čuvamo dok je pjesma u izradi i isporuci, zatim je brišemo.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6 md:py-20">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Privatnost</h1>
        <div className="mt-10 space-y-7">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-lg font-bold">{s.h}</h2>
              <p className="mt-1.5 leading-relaxed text-ink-soft">{s.p}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
