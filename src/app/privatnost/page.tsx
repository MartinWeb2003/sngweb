import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Zaštita privatnosti",
  description: `Kako ${siteConfig.brandName} koristi i čuva podatke iz narudžbe.`,
  alternates: { canonical: "/privatnost" },
};

const sections = [
  {
    h: "Koje podatke prikupljamo",
    p: "Kad pošalješ narudžbu, primamo podatke koje upišeš u obrazac: e-mail adresu, ime primatelja i priču za pjesmu, a po želji i tvoje ime, broj mobitela, prigodu, stil glazbe i datum proslave. Uz narudžbu spremamo broj narudžbe, iznos, odabrane dodatke i status (čeka uplatu, plaćeno, u izradi, isporučeno) s datumima.",
  },
  {
    h: "Plaćanje",
    p: "Na našoj stranici ne upisuješ podatke o kartici. Plaćanje ide preko službene Revolut stranice (revolut.me), gdje plaćaš karticom, Apple Payem ili Revolutom. Podatke o kartici obrađuje Revolut prema svojim pravilima privatnosti i mi ih ne vidimo. Od uplate vidimo samo ime platitelja, iznos, datum i opis plaćanja, kako bismo uplatu povezali s narudžbom.",
  },
  {
    h: "Zašto ih koristimo",
    p: "Podatke koristimo isključivo za izradu i isporuku tvoje pjesme, za dogovor oko uplate i za odgovore na tvoja pitanja. Pravna osnova je izvršenje narudžbe koju si zatražio/la (čl. 6. st. 1. t. (b) GDPR-a).",
  },
  {
    h: "Kome ih dajemo",
    p: "Podatke ne prodajemo niti dijelimo u marketinške svrhe. Za rad stranice koristimo vanjske usluge koje podatke obrađuju samo u naše ime i prema našim uputama: Supabase (baza u kojoj se čuvaju narudžbe), Resend (slanje e-mailova o narudžbi i uplati) i Vercel (smještaj stranice). Neke od tih usluga mogu podatke obrađivati i izvan Europske unije, uz zaštitne mjere koje propisuje GDPR, poput standardnih ugovornih klauzula.",
  },
  {
    h: "Koliko ih čuvamo",
    p: "Narudžbu čuvamo u bazi koliko je potrebno za izradu, isporuku i eventualne ispravke pjesme, te koliko to traže računovodstveni i porezni propisi. Nakon toga je brišemo. Brisanje svoje narudžbe možeš zatražiti i ranije, osim podataka koje moramo čuvati po zakonu.",
  },
  {
    h: "Tvoja prava",
    p: `Možeš zatražiti uvid, ispravak ili brisanje svojih podataka, kao i ograničenje obrade. Dovoljno je pisati na ${siteConfig.ownerEmail}. Imaš pravo i na prigovor Agenciji za zaštitu osobnih podataka (AZOP).`,
  },
  {
    h: "Kolačići",
    p: "Stranica ne koristi kolačiće za praćenje ni oglašavanje. Jedini kolačić je tehnički nužan kolačić za prijavu u administraciju narudžbi, koji se postavlja samo nama, ne posjetiteljima.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Zaštita privatnosti</h1>
        <p className="mt-4 text-lg text-ink-soft">
          Kratko i jasno: tvoje podatke koristimo samo da bismo napravili i isporučili tvoju pjesmu.
        </p>
        <div className="mt-10 space-y-8">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-xl font-bold">{s.h}</h2>
              <p className="mt-2 leading-relaxed text-ink-soft">{s.p}</p>
            </section>
          ))}
        </div>
        <p className="mt-12 text-sm text-ink-soft">
          Kontakt: <a className="underline" href={`mailto:${siteConfig.ownerEmail}`}>{siteConfig.ownerEmail}</a>
        </p>
      </main>
      <Footer />
    </>
  );
}
