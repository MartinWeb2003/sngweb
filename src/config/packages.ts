import { saleOn } from "./site";

/**
 * What customers buy: one package each, no add-ons. Prices, contents and delivery live here;
 * the order form, pricing section, Stripe, e-mails and admin all read from this list.
 */
export type PackageId = "mini" | "pjesma" | "standard" | "pozivnica" | "obitelj" | "duo";

export interface Package {
  id: PackageId;
  name: string;
  price: number;
  /** One line under the name. */
  short: string;
  /** Pay button on the preview page, in the accusative: "Uzmi {cta} za 15 €". */
  cta: string;
  /** What's inside, shown as check rows. */
  includes: string[];
  /** Delivery promise, e.g. "isti dan". */
  delivery: string;
  /** Fulfilment flags stored with the order (admin board, e-mails). */
  video: boolean;
  express: boolean;
  badge?: string;
  /** Only offered while the holiday offer (siteConfig.sale) runs. */
  seasonal?: boolean;
  /**
   * Regular price, shown struck through while the sale (siteConfig.sale) runs. When the sale ends this IS the price
   * again, so the deadline on the site is true. To keep the lower price for good, delete `was` (and the sale claim).
   * EU price rules: this must be the lowest price charged in the 30 days before the sale.
   */
  was?: number;
  /** The form asks about two people instead of one. */
  twoPeople?: boolean;
}

export const PACKAGES: Package[] = [
  {
    id: "mini",
    cta: "mini pjesmicu",
    name: "Mini pjesmica",
    price: 7,
    short: "Kratka pjesma s imenom, za brzu čestitku",
    includes: ["Oko 75 sekundi: refren s imenom, strofa i završetak", "Kratki video za WhatsApp i Viber", "Gotovo za 1 do 2 dana"],
    delivery: "1 do 2 dana",
    video: true,
    express: false,
  },
  {
    // No video: with automatic songs this one is made and e-mailed without any work by the owner.
    id: "pjesma",
    cta: "pjesmu",
    name: "Samo pjesma",
    price: 10,
    was: 15,
    short: "Cijela pjesma s imenom, bez videa",
    includes: ["Cijela pjesma s imenom i vašim forama (MP3)", "Stiže na e-mail par minuta nakon plaćanja"],
    delivery: "isti dan",
    video: false,
    express: true,
  },
  {
    id: "standard",
    cta: "pjesmu i video",
    name: "Pjesma + video",
    price: 15,
    was: 25,
    short: "Cijela pjesma i animirani video",
    includes: [
      "Cijela pjesma s imenom i vašim forama (MP3)",
      "Animirani video za WhatsApp i Viber (MP4)",
      "Hitna izrada uključena: gotovo isti dan",
    ],
    delivery: "isti dan",
    video: true,
    express: true,
    badge: "Preporučujemo",
  },
  {
    id: "pozivnica",
    cta: "pozivnicu",
    name: "Video pozivnica",
    price: 10,
    short: "Za rođendan, krštenje ili vjenčanje",
    includes: [
      "Pjesma s imenom slavljenika i detaljima proslave",
      "Animirani video: datum, sat i mjesto na ekranu",
      "Spremno za slanje gostima na WhatsApp i Viber",
    ],
    delivery: "1 do 2 dana",
    video: true,
    express: false,
  },
  {
    id: "obitelj",
    cta: "obiteljski paket",
    name: "Obiteljski paket",
    price: 22,
    short: "Za velike prigode i cijelu obitelj",
    includes: [
      "Sve iz paketa Pjesma + video",
      "Druga verzija pjesme u drugom stilu",
      "Tekst pjesme kao čestitka za ispis (PDF)",
    ],
    delivery: "isti dan",
    video: true,
    express: true,
  },
  {
    id: "duo",
    cta: "2 pjesme",
    name: "2 pjesme",
    price: 25,
    short: "Dvije osobe, dvije pjesme s videom",
    includes: ["Dvije pjesme, svaka sa svojim imenom", "Animirani video za obje", "Hitna izrada uključena"],
    delivery: "isti dan",
    video: true,
    express: true,
    badge: "Uz akciju",
    seasonal: true,
    twoPeople: true,
  },
];

export const DEFAULT_PACKAGE: PackageId = "standard";

/**
 * Add-on on the preview page: the song's lyrics as a print-ready PDF, built on the fly from the stored lyrics
 * (/api/pjesma/tekst), so it costs nothing to make. Included in packages listed in `includedIn`.
 */
export const LYRICS_PDF = {
  price: 3,
  name: "Tekst pjesme za ispis (PDF)",
  short: "Lijepo složen tekst, za uokviriti ili priložiti uz poklon",
  includedIn: ["obitelj"] as PackageId[],
};

/** Whether a (paid) order gets the lyrics PDF: bought as an add-on or included in the package. */
export const hasLyricsPdf = (r: { package?: string | null; story?: string | null; gen?: { pdf?: boolean } | null }) =>
  !!r.gen?.pdf || LYRICS_PDF.includedIn.includes(packageOfRow(r)?.id as PackageId);

/** A package at the price that applies now: the sale price while the sale runs, the regular one after it. */
const priced = (p: Package, on: boolean): Package => (on || !p.was ? p : { ...p, price: p.was, was: undefined });

export const packageById = (id: string | null | undefined): Package | undefined => {
  const p = PACKAGES.find((x) => x.id === id);
  return p && priced(p, saleOn());
};

/** Packages on offer now: seasonal ones only during the sale, and struck-through prices only during the sale. */
export const availablePackages = (now?: Date): Package[] => {
  const on = saleOn(now);
  return PACKAGES.filter((p) => !p.seasonal || on).map((p) => priced(p, on));
};

/** Lowest price on offer, for "već od 7 €". */
export const fromPrice = () => Math.min(...availablePackages().map((p) => p.price));

/** Orders saved before the package column existed carry the package as "[paket:mini] " in front of the story. */
export const STORY_TAG = /^\[paket:(\w+)\]\s*/;

/** Package of a saved order, or undefined for orders from before packages (song + add-ons). */
export function packageOfRow(r: { package?: string | null; story?: string | null }) {
  return packageById(r.package) ?? packageById(r.story?.match(STORY_TAG)?.[1]);
}

/** Story without the fallback package tag. */
export const cleanStory = (story: string) => story.replace(STORY_TAG, "");

/** "Pjesma + video" for package orders, "Pjesma + video, hitno" for old add-on orders. */
export function packageLabel(r: { package?: string | null; story?: string | null; video: boolean; express: boolean }) {
  const p = packageOfRow(r);
  if (p) return p.name;
  return `${r.video ? "Pjesma + video" : "Pjesma"}${r.express ? ", hitno" : ""}`;
}

/**
 * Packages offered on /pregled after a preview: invitations stay invitations; songs get the song packages
 * (not the two-person bundle, whose second song needs its own details).
 */
export function previewOffers(r: { package?: string | null; story?: string | null; occasion?: string | null }, now?: Date) {
  const invite = packageOfRow(r)?.id === "pozivnica";
  return availablePackages(now).filter((p) => (invite ? p.id === "pozivnica" : p.id !== "pozivnica" && !p.twoPeople));
}
