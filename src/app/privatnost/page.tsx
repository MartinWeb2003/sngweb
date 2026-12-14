import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CookieSettingsButton } from "@/components/Tracking";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Privatnost",
  description: `Kako ${siteConfig.brandName} koristi podatke iz narudžbe.`,
  alternates: { canonical: "/privatnost" },
};

const sections: { id?: string; h: string; p: string }[] = [
  {
    h: "Što prikupljamo",
    p: "Podatke koje upišeš u narudžbu: e-mail, ime primatelja i priču za pjesmu, a po želji i svoje ime, broj mobitela, prigodu, stil i datum.",
  },
  {
    h: "Zašto",
    p: "Samo da bismo napravili i isporučili tvoju pjesmu i javili ti se oko uplate. Podatke ne prodajemo. S Metom dijelimo samo ono što piše pod „Kolačići i Meta Pixel”, i to samo uz tvoju privolu.",
  },
  {
    h: "Plaćanje",
    p: "Plaćaš na službenoj stranici pružatelja plaćanja (Stripe). Podatke o kartici ne vidimo, od uplate vidimo samo ime, iznos i opis plaćanja.",
  },
  {
    h: "Statistika posjeta",
    p: "Brojimo posjete i nekoliko radnji na stranici (koje stranice se otvaraju, odakle je posjet došao, uređaj, država te dolazak do obrasca i narudžbu) u vlastitoj bazi, bez kolačića i bez spremanja tvoje IP adrese. Posjetitelja prepoznajemo samo unutar istog dana, preko sažetka (hash) koji se svaki dan mijenja, pa te ne možemo pratiti iz dana u dan ni povezati s tobom. Ništa od toga ne dijelimo. Što upišeš u obrazac ne bilježimo.",
  },
  {
    h: "Koliko čuvamo",
    p: "Narudžbu čuvamo dok je pjesma u izradi i isporuci, zatim je brišemo.",
  },
  {
    id: "kolacici",
    h: "Kolačići i Meta Pixel",
    p: "Oglašavamo se na Facebooku i Instagramu. Samo ako to dopustiš u obavijesti o kolačićima, učitavamo Meta Pixel (Meta Platforms Ireland Ltd.) i šaljemo Meti koje stranice otvaraš, kad dođeš do obrasca za narudžbu i kad naručiš (iznos i vrstu paketa), a kasnije i da je narudžba plaćena. Uz to Meta dobiva tvoju IP adresu i podatke o pregledniku, a uz narudžbu i e-mail i broj mobitela, ali samo kao jednosmjerni sažetak (hash) iz kojeg se ne mogu pročitati. Tako vidimo koji oglasi rade i ne prikazujemo ih uzalud. Pravna osnova je tvoja privola. Ako odbiješ, ništa od toga se ne učitava ni šalje, a stranica i narudžba rade jednako.",
  },
  {
    h: "Koje kolačiće koristimo",
    p: "mp_consent pamti tvoj odabir (6 mjeseci, nužan, bez njega bismo te pitali na svakoj stranici). Samo uz privolu: _fbp i _fbc od Mete (do 90 dana), za prepoznavanje posjeta i klika na oglas. Osim toga, za vrijeme posjeta u pregledniku pamtimo oznake oglasa iz linka (utm_source, utm_medium, utm_campaign, utm_content) i spremamo ih uz narudžbu, da znamo preko kojeg je oglasa stigla. Te oznake ne dijelimo ni s kim.",
  },
  {
    h: "Promjena odluke",
    p: "Odluku možeš promijeniti bilo kad preko poveznice „Postavke kolačića” u podnožju stranice ili gumbom ispod. Ako povučeš privolu, brišemo Metine kolačiće iz tvog preglednika i više ništa ne šaljemo. Za brisanje podataka iz narudžbe ili bilo koje pitanje piši nam na e-mail.",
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
            <section key={s.h} id={s.id} className="scroll-mt-24">
              <h2 className="font-display text-lg font-bold">{s.h}</h2>
              <p className="mt-1.5 leading-relaxed text-ink-soft">{s.p}</p>
            </section>
          ))}
          <p className="leading-relaxed text-ink-soft">
            Kontakt: <a href={`mailto:${siteConfig.ownerEmail}`} className="font-semibold text-ink underline underline-offset-2">{siteConfig.ownerEmail}</a>
          </p>
          <CookieSettingsButton className="inline-flex min-h-12 items-center rounded-full border-2 border-ink px-5 font-semibold hover:bg-cream" />
        </div>
      </main>
      <Footer />
    </>
  );
}
