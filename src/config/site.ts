import type { SampleItem } from "@/types/order";

interface PaymentDetails {
  iban: string;
  recipient: string;
  keksPayPhone: string;
  revolutTag: string;
  /** revolut.me payment link; shown as a "Plati Revolutom" button after the order is sent. */
  revolutLink: string;
}

/**
 * Central business config. Edit prices, contact details, payment details and
 * samples here; every page and the order e-mail read from this file.
 */
export const siteConfig = {
  brandName: "moja pjesma",
  tagline: "Personalizirane pjesme i animirane video čestitke",
  /** Public URL used for canonical links, sitemap and OpenGraph. Override with NEXT_PUBLIC_SITE_URL. */
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),

  /** Public contact address shown on the site. Orders go to OWNER_GMAIL (falls back to this). */
  ownerEmail: "mojacustompjesma@gmail.com",

  socialLinks: {
    facebook: "https://www.facebook.com/moja.pjesma.hr",
    instagram: "", // e.g. "https://www.instagram.com/moja.pjesma.hr" (hidden while empty)
  } as { facebook: string; instagram: string },

  pricing: {
    baseSong: 15,
    videoAddon: 15,
    expressAddon: 10,
    currency: "€",
  },

  delivery: {
    standard: "1 do 2 dana",
    express: "isti dan",
  },

  /**
   * true  → the confirmation screen shows the payment details below right away.
   * false → it says we'll e-mail payment details within an hour.
   * Payment rows with an empty value are hidden; if all are empty the "we'll e-mail you" text is shown.
   */
  showPaymentDetailsOnConfirm: true as boolean,
  paymentDetails: {
    iban: "", // e.g. "HR12 3456 7890 1234 5678 9"
    recipient: "", // name of the account holder
    keksPayPhone: "", // e.g. "091 234 5678"
    revolutTag: "@pjesmar",
    revolutLink: "https://revolut.me/pjesmar",
  } as PaymentDetails,
  /** Prefix of generated order IDs (#PJ-2048). */
  orderPrefix: "PJ",

  samples: [
    {
      id: "ivane-rodendan",
      title: "Ivane, sretan rođendan",
      subtitle: "Rođendan · hercegovački pop-folk",
      category: "rodendani",
      type: "video",
      src: "/samples/rodendan-ivan.mp4",
      poster: "/samples/rodendan-ivan.webp",
      duration: "1:09",
      lyrics: ["Ivane, Ivane, sretan ti rođendan!", "Neka ti je svaka staza puna sunca svaki dan"],
      preset: { occasion: "Rođendan", musicStyle: "Tamburaški / Narodno", video: true },
    },
    {
      id: "baka-i-dida",
      title: "Bit ćete baka i dida",
      subtitle: "Najava trudnoće · ukulele pop",
      category: "pozivnice",
      type: "video",
      src: "/samples/najava-baka-i-dida.mp4",
      poster: "/samples/najava-baka-i-dida.webp",
      duration: "0:36",
      lyrics: ["Malo srce kuca, nosi sunce u naš dom", "U lipnju stiže netko mali…"],
      preset: { occasion: "Pozivnica (Krštenje/Vjenčanje)", musicStyle: "Emotivna balada", video: true },
    },
    {
      id: "black-friday",
      title: "Nisam potrošila, uštedjela sam",
      subtitle: "Za dečka / curu · zabavni pop",
      category: "ljubav",
      type: "video",
      src: "/samples/ljubav-black-friday.mp4",
      poster: "/samples/ljubav-black-friday.webp",
      duration: "0:41",
      lyrics: ["Nisam potrošila 300 €", "UŠTEDJELA sam 450 €!"],
      preset: { occasion: "Godišnjica / Ljubav", musicStyle: "Pop / Zabavno", video: true },
    },
    {
      id: "rex-carape",
      title: "Rex, vrati čarape!",
      subtitle: "Pjesmica o ljubimcu · veseli jingle",
      category: "jinglovi",
      type: "video",
      src: "/samples/jingle-rex.mp4",
      poster: "/samples/jingle-rex.webp",
      duration: "0:36",
      lyrics: ["Tko mi je opet uzeo čarape?!", "Rex, Rex, Rex…"],
      preset: { occasion: "Ostalo", musicStyle: "Veselo i zabavno", video: true },
    },
    {
      id: "petra-vozi",
      title: "Pazi, Petra vozi!",
      subtitle: "Položen vozački · veseli jingle",
      category: "jinglovi",
      type: "video",
      src: "/samples/jingle-petra.mp4",
      poster: "/samples/jingle-petra.webp",
      duration: "0:34",
      lyrics: ["Petra ima vozačku", "Svi se sklonite, cesta gori!"],
      preset: { occasion: "Ostalo", musicStyle: "Moderni Jingle", video: true },
    },
    {
      id: "ivani-imendan",
      title: "Ivane, sretan imendan",
      subtitle: "Imendan · tamburaški jingle (samo MP3)",
      category: "rodendani",
      type: "audio",
      src: "/samples/imendan-ivani.mp3",
      duration: "0:31",
      lyrics: ["Danas slavimo, čaše dižemo", "Za našeg Ivana složno pjevamo"],
      preset: { occasion: "Rođendan", musicStyle: "Tamburaški / Narodno", video: false },
    },
  ] satisfies SampleItem[],
} as const;

export const sampleFilters = [
  { id: "sve", label: "Sve" },
  { id: "rodendani", label: "Rođendani" },
  { id: "ljubav", label: "Ljubav & Godišnjice" },
  { id: "pozivnice", label: "Video pozivnice & Kumstva" },
  { id: "jinglovi", label: "Jinglovi" },
] as const;

export const occasions = [
  "Rođendan",
  "Godišnjica / Ljubav",
  "Pozivnica (Krštenje/Vjenčanje)",
  "Pitalica za kumstvo",
  "Blagdanska čestitka",
  "Jingle za tvrtku",
  "Ostalo",
] as const;

export const musicStyles = [
  "Veselo i zabavno",
  "Emotivna balada",
  "Pop / Zabavno",
  "Tamburaški / Narodno",
  "Dječja pjesmica",
  "Moderni Jingle",
] as const;

/** "15 €" with a non-breaking space, so the € never wraps onto its own line (e-mails on phones). */
export const formatPrice = (n: number) => `${n}\u00a0${siteConfig.pricing.currency}`;
