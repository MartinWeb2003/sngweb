
interface PaymentDetails {
  iban: string;
  recipient: string;
  /** BIC/SWIFT of the IBAN's bank (Revolut: REVOLT21), shown with the bank transfer details. */
  bic: string;
  /** Bank name shown with the transfer details, e.g. "Revolut Bank UAB, Vilnius". */
  bankName: string;
  keksPayPhone: string;
  revolutTag: string;
  /** revolut.me payment link; shown as a "Plati Revolutom" button after the order is sent. */
  revolutLink: string;
  /** Name the payer sees on the Revolut page. Shown up front so it doesn't look like paying a stranger. */
  revolutName: string;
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
    videoAddon: 10,
    expressAddon: 5,
    currency: "€",
  },

  /**
   * Time-limited sale. While it runs the song costs songPrice instead of pricing.baseSong and, when
   * freeExpressWithVideo is on, express delivery is free with song + video. It switches itself off at
   * endsAt (prices go back to normal on their own); set active: false to stop it early.
   */
  sale: {
    active: true as boolean,
    name: "Božićno-novogodišnja akcija",
    /** Short name for phones. */
    shortName: "Božićna akcija",
    endsAt: "2027-01-06T23:59:59+01:00",
    endsLabel: "6. 1.",
    songPrice: 10,
    freeExpressWithVideo: true as boolean,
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
  /**
   * Which checkout customers get: "paypal" (PayPal or card as guest; needs PAYPAL_CLIENT_ID/SECRET),
   * "stripe" (card, Apple Pay, Google Pay; needs STRIPE_SECRET_KEY) or "revolut" (revolut.me link).
   * Without the chosen provider's keys the site uses Revolut. Webhooks stay on for checkouts already opened.
   */
  checkout: "stripe" as "stripe" | "paypal" | "revolut",
  /**
   * "manual": no order form; the order section explains how to pay (Revolut link or bank transfer to the IBAN)
   * and e-mail the details (components/OrderGuide). "form": the order form with online checkout (OrderConfigurator).
   */
  orderMode: "form" as "manual" | "form",
  /** Show the HUB3 "slikaj i plati" barcode under the bank details (off: Croatian bank apps read the code but reject a non-HR IBAN; turn on once the IBAN is Croatian). */
  hub3Barcode: false as boolean,
  paymentDetails: {
    iban: "LT70 3250 0645 2994 7791", // your Revolut IBAN (Revolut app → Račun → Podaci o računu); the bank transfer box shows once this is set
    recipient: "Ante Novaković", // account holder name exactly as on the account (banks check it)
    bic: "REVOLT21",
    bankName: "Revolut Bank UAB, Vilnius (Litva)",
    keksPayPhone: "", // e.g. "091 234 5678"
    revolutTag: "@pjesmar",
    revolutLink: "https://revolut.me/pjesmar",
    revolutName: "Martin B.",
  } as PaymentDetails,
  /** Prefix of generated order IDs (#PJ-2048). */
  orderPrefix: "PJ",

} as const;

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

/** True while the sale runs (active flag on and endsAt not passed). */
export const saleOn = (now: Date = new Date()) =>
  siteConfig.sale.active && now.getTime() < new Date(siteConfig.sale.endsAt).getTime();

/** Song price right now (sale price while the sale runs). */
export const songPrice = (now?: Date) => (saleOn(now) ? siteConfig.sale.songPrice : siteConfig.pricing.baseSong);

/** True when express is free for this order (sale running and the order includes the video). */
export const freeExpress = (video: boolean, now?: Date) => saleOn(now) && siteConfig.sale.freeExpressWithVideo && video;

/** "Na Revolutu će pisati Martin B., to smo mi iz moja pjesma." (empty when no name is set) */
export const recipientLine = () => {
  const n = siteConfig.paymentDetails.revolutName;
  return n ? `Na Revolutu će pisati ${n}, to smo mi iz ${siteConfig.brandName}.` : "";
};

/** Payment note for an order, e.g. "PJ-2048 NE BRISATI". The ID is how we match the payment to the order. */
export const paymentNote = (orderId: string) => `${orderId.replace(/^#/, "")} NE BRISATI`;

/** Revolut link with the payment note already filled in (revolut.me reads ?note=; it ignores amounts). */
export const revolutPayUrl = (orderId: string) => {
  const link = siteConfig.paymentDetails.revolutLink;
  return link ? `${link}?currency=EUR&note=${encodeURIComponent(paymentNote(orderId))}` : "";
};

/** "15 €" with a non-breaking space, so the € never wraps onto its own line (e-mails on phones). */
// Decimals only when needed (old 0,10 € test orders still show correctly in /admin).
export const formatPrice = (n: number) =>
  `${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")}\u00a0${siteConfig.pricing.currency}`;

/** Sale discount on the song in percent, e.g. 33. */
export const salePercent = () =>
  Math.round((1 - siteConfig.sale.songPrice / siteConfig.pricing.baseSong) * 100);
