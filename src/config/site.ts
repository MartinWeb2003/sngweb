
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

/** The site lives on www; the bare domain only redirects there, and webhooks don't follow redirects. */
function withWww(url: string) {
  return url.replace(/^https?:\/\/mojapjesma\.eu/, "https://www.mojapjesma.eu").replace(/\/+$/, "");
}

/**
 * Central business config. Edit prices, contact details, payment details and
 * samples here; every page and the order e-mail read from this file.
 */
export const siteConfig = {
  brandName: "moja pjesma",
  tagline: "Personalizirane pjesme i animirane video čestitke",
  /** Public URL used for canonical links, sitemap and OpenGraph. Override with NEXT_PUBLIC_SITE_URL. */
  siteUrl: withWww(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  ),

  /** Public contact address shown on the site. Orders go to OWNER_GMAIL (falls back to this). */
  ownerEmail: "mojacustompjesma@gmail.com",

  socialLinks: {
    facebook: "https://www.facebook.com/moja.pjesma.hr",
    instagram: "", // e.g. "https://www.instagram.com/moja.pjesma.hr" (hidden while empty)
  } as { facebook: string; instagram: string },

  /** Package prices live in config/packages.ts. */
  pricing: {
    currency: "€",
  },

  /**
   * Sale: packages with a `was` price (config/packages.ts) cost less while it runs, and go back to `was` at endsAt.
   * The top bar names those packages and counts down. Set active: false to stop it early.
   */
  sale: {
    active: true as boolean,
    name: "Novogodišnja akcija",
    shortName: "Novogodišnja akcija",
    endsAt: "2027-01-06T23:59:59+01:00",
    endsLabel: "6. 1.",
  },

  delivery: {
    standard: "1 do 2 dana",
    express: "isti dan",
  },

  /**
   * "Poslušaj prije plaćanja": the order form sends the order without payment, we make a ~60 s preview and send it
   * from /admin (Pošalji pregled); the customer pays from the /pregled page. eta is the promise shown everywhere.
   */
  preview: {
    enabled: true as boolean,
    /**
     * Automatic preview: the site writes the lyrics (Claude) and generates the preview (Runware, ACE-Step 1.5 XL)
     * while the customer waits on /pregled. Needs ANTHROPIC_API_KEY and RUNWARE_API_KEY; without them, or with
     * GENERATION_ENABLED=false, orders fall back to the manual preview from /admin.
     */
    auto: true as boolean,
    /** Length of the preview: chorus (name in the first second) + first verse; slow songs get 7 s more. */
    seconds: 45,
    /** Full song length after payment, by package (the preview is extended into it). */
    fullSeconds: { mini: 75, default: 150 } as Record<string, number>,
    /** How long the automatic preview takes, shown in the form and on the waiting screen. */
    eta: "za minutu-dvije",
    /**
     * Prices are revealed only on the buyer's own preview page, after they hear their song. The rest of the site,
     * meta descriptions and the share image say "poslušaj besplatno" instead.
     */
    hidePrices: true as boolean,
    /** Manual fallback: when we make previews by hand. */
    manualEta: "za nekoliko sati",
    hours: "svaki dan od 8 do 22 h",
  },

  /** Money-back promise shown on the site, the preview page and in the FAQ. */
  guarantee: {
    title: "Ako ih ne dirne, vraćamo ti novac",
    short: "Ako ih ne dirne, vraćamo novac",
    days: 7,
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

/**
 * What the order form writes out; everything else is typed under "Ostalo". The most picked in the orders all year round
 * (43 orders, 23 Dec 2026). "Blagdanska čestitka" led in December 2026: add it back before the next holidays.
 */
export const topOccasions = ["Rođendan", "Godišnjica / Ljubav"];
export const topStyles = ["Veselo i zabavno", "Emotivna balada", "Pop / Zabavno"];

/** The occasion as we report it to Meta: only our own labels, never what a buyer typed. */
export const occasionCategory = (o?: string | null) => ((occasions as readonly string[]).includes(o ?? "") ? o! : "Ostalo");

/** True while the sale runs (active flag on and endsAt not passed). */
export const saleOn = (now: Date = new Date()) =>
  siteConfig.sale.active && now.getTime() < new Date(siteConfig.sale.endsAt).getTime();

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


/** False while prices are kept for the preview page only (see preview.hidePrices). */
export const showPrices = () =>
  !(siteConfig.orderMode === "form" && siteConfig.preview.enabled && siteConfig.preview.auto && siteConfig.preview.hidePrices);
