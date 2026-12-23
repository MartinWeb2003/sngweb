import { ChevronDown } from "lucide-react";
import { formatPrice, musicStyles, showPrices, siteConfig } from "@/config/site";
import { availablePackages } from "@/config/packages";
import { JsonLd } from "./JsonLd";

const d = siteConfig.delivery;

/** Questions people ask before paying (preview, money back, delivery, sound, genre, payment). Built per render so sale prices stay current. */
const getFaqs = () => {
  const list = availablePackages()
    .map((pk) => `${pk.name} ${formatPrice(pk.price)}`)
    .join(", ");
  const prices = showPrices() ? `Paketi: ${list}. Sve je uključeno u cijenu, bez dodataka.` : "";
  const pv = siteConfig.preview;
  const g = siteConfig.guarantee;
  const previewFaqs =
    siteConfig.orderMode === "form" && pv.enabled
      ? [
          {
            q: "Mogu li čuti pjesmu prije plaćanja?",
            a: pv.auto
              ? `Možeš. Nakon što odgovoriš na par pitanja, prvih ${pv.seconds} sekundi pjesme (refren s imenom) slušaš ${pv.eta}, odmah na stranici, besplatno i bez obveze. Šaljemo ti ga i na e-mail. Ako ti se svidi, odabereš paket, platiš i cijela pjesma stiže na mail par minuta kasnije, kao nastavak pregleda.`
              : `Možeš. Nakon što odgovoriš na par pitanja, prvih ${pv.seconds} sekundi pjesme šaljemo ti na e-mail ${pv.eta} (${pv.hours}), besplatno i bez obveze. Ako ti se svidi, platiš i dobivaš cijelu pjesmu. Ako ti se žuri, na kraju narudžbe možeš preskočiti pregled i odmah platiti.`,
          },
        ]
      : [];
  return [
  ...previewFaqs,
  {
    q: "Što ako im se ne svidi?",
    a: `Zato prvo besplatno poslušaš pregled i plaćaš tek ako ti se svidi. A ako ih cijela pjesma ne dirne, javi nam se unutar ${g.days} dana od isporuke na ${siteConfig.ownerEmail} i vraćamo ti cijeli iznos.`,
  },
  {
    q: "Koliko traje izrada?",
    a: `Paketi Pjesma + video i Obiteljski paket stižu na e-mail ${d.express}, uključeno u cijenu. Mini pjesmica i Video pozivnica stižu za ${d.standard} od uplate.`,
  },
  {
    q: "Kako zvuči gotova pjesma?",
    a: "Kao prava, gotova pjesma s vokalom i glazbom, a tekst na hrvatskom pišemo samo za tebe, s imenima, uspomenama i forama koje nam pošalješ. Pusti primjer na vrhu stranice i čuj sam/a.",
  },
  {
    q: "Mogu li odabrati žanr?",
    a: `Možeš. Biraš između stilova: ${musicStyles.join(", ")}, ili upišeš svoj. Ako ne odabereš, mi biramo ono što najbolje paše prigodi.`,
  },
  {
    q: "Kako se plaća?",
    a:
      siteConfig.orderMode === "manual"
        ? `Uplatiš iznos Revolutom${siteConfig.paymentDetails.iban ? " ili običnom bankovnom uplatom na naš IBAN iz bilo koje banke" : ""}, s kodom narudžbe u opisu uplate, i pošalješ nam detalje na mail. ${prices} S izradom krećemo čim vidimo uplatu.`
        : siteConfig.checkout === "stripe"
        ? `${siteConfig.preview.enabled ? (siteConfig.preview.auto ? "Kad poslušaš besplatni pregled, odabereš paket i plaćaš" : "Kad poslušaš besplatni pregled (ili odmah, ako ga preskočiš), plaćaš") : "Nakon narudžbe plaćaš"} na službenoj Stripe stranici za plaćanje: karticom, Apple Payem ili Google Payem, bez registracije. Iznos je već upisan, a podatke kartice ne vidimo. ${prices} S izradom krećemo čim plaćanje prođe.`
        : siteConfig.checkout === "paypal"
        ? `Nakon narudžbe plaćaš preko PayPala: karticom, bez PayPal računa, ili PayPalom. Iznos je već upisan. ${prices} S izradom krećemo čim plaćanje prođe.`
        : `Nakon narudžbe odmah dobivaš link za plaćanje preko službene Revolut stranice: karticom, Apple Payem ili Revolutom, bez registracije. ${prices} S izradom krećemo čim vidimo uplatu.`,
  },
  ];
};

const faqLdOf = (faqs: ReturnType<typeof getFaqs>) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

export function Faq() {
  const faqs = getFaqs();
  return (
    <section id="pitanja" className="py-20 md:py-24">
      <JsonLd data={faqLdOf(faqs)} />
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
