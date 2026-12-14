import { ChevronDown } from "lucide-react";
import { formatPrice, musicStyles, siteConfig } from "@/config/site";
import { JsonLd } from "./JsonLd";

const p = siteConfig.pricing;
const d = siteConfig.delivery;

/** The four questions people ask before paying (delivery time, sound, genre, payment). */
export const faqs = [
  {
    q: "Koliko traje izrada?",
    a: `Gotovu pjesmu dobivaš na e-mail za ${d.standard} od uplate. Trebaš je brže? Uz hitnu izradu (+${formatPrice(p.expressAddon)}) stiže ${d.express}.`,
  },
  {
    q: "Kako zvuči gotova pjesma?",
    a: "Kao prava, gotova pjesma s vokalom i glazbom, a tekst na hrvatskom pišemo samo za tebe, s imenima, uspomenama i forama koje nam pošalješ. Pusti primjer na vrhu stranice i čuj sam/a.",
  },
  {
    q: "Mogu li odabrati žanr?",
    a: `Možeš. Biraš između stilova: ${musicStyles.join(", ")}. Ako ne odabereš, mi biramo ono što najbolje paše prigodi.`,
  },
  {
    q: "Kako se plaća?",
    a:
      siteConfig.orderMode === "manual"
        ? `Uplatiš iznos Revolutom${siteConfig.paymentDetails.iban ? " ili običnom bankovnom uplatom na naš IBAN iz bilo koje banke" : ""}, s kodom narudžbe u opisu uplate, i pošalješ nam detalje na mail. Pjesma je ${formatPrice(p.baseSong)}, animirani video +${formatPrice(p.videoAddon)}. S izradom krećemo čim vidimo uplatu.`
        : siteConfig.checkout === "stripe"
        ? `Nakon narudžbe plaćaš na službenoj Stripe stranici za plaćanje: karticom, Apple Payem ili Google Payem, bez registracije. Iznos je već upisan, a podatke kartice ne vidimo. Pjesma je ${formatPrice(p.baseSong)}, animirani video +${formatPrice(p.videoAddon)}. S izradom krećemo čim plaćanje prođe.`
        : siteConfig.checkout === "paypal"
        ? `Nakon narudžbe plaćaš preko PayPala: karticom, bez PayPal računa, ili PayPalom. Iznos je već upisan. Pjesma je ${formatPrice(p.baseSong)}, animirani video +${formatPrice(p.videoAddon)}. S izradom krećemo čim plaćanje prođe.`
        : `Nakon narudžbe odmah dobivaš link za plaćanje preko službene Revolut stranice: karticom, Apple Payem ili Revolutom, bez registracije. Pjesma je ${formatPrice(p.baseSong)}, animirani video +${formatPrice(p.videoAddon)}. S izradom krećemo čim vidimo uplatu.`,
  },
];

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export function Faq() {
  return (
    <section id="pitanja" className="py-20 md:py-24">
      <JsonLd data={faqLd} />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">Česta pitanja</h2>
        <div className="mt-8 divide-y divide-line rounded-3xl border border-line bg-white/70">
          {faqs.map((f) => (
            <details key={f.q} className="group px-5 sm:px-6">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="pb-5 leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
