import type { PreselectDetail } from "@/types/order";

/**
 * What we make, shown as option cards in the showcase section.
 */
export type ProductId = "rodendan" | "pozivnica" | "kumstvo" | "bozic" | "ljubav" | "tvrtke";
export type ProductIcon = "cake" | "party" | "handshake" | "gift" | "heart" | "briefcase";

export interface Product {
  id: ProductId;
  icon: ProductIcon;
  title: string;
  description: string;
  /** What the customer gets, shown as small check chips. */
  includes: string[];
  /** SEO landing page for this occasion, if there is one. */
  href?: string;
  /** Pre-fills the order form. */
  preset: PreselectDetail;
}

export const products: Product[] = [
  {
    id: "rodendan",
    icon: "cake",
    title: "Rođendanska pjesma",
    description:
      "Pjesma s imenom slavljenika, godinama i vašim internim forama. Za obiteljsku grupu, za tortu ili kao poklon koji nitko drugi nema.",
    includes: ["Pjesma s imenom", "Animirani video", "Za WhatsApp i Viber"],
    href: "/poklon-za-rodendan",
    preset: { occasion: "Rođendan", video: true },
  },
  {
    id: "ljubav",
    icon: "heart",
    title: "Pjesma za godišnjicu i ljubav",
    description: "Za godišnjicu braka ili veze, Valentinovo ili samo zato. Vaša priča i vaše fore, s njegovim ili njezinim imenom u refrenu.",
    includes: ["Vaša priča u tekstu", "Video po želji"],
    preset: { occasion: "Godišnjica / Ljubav", video: true },
  },
  {
    id: "pozivnica",
    icon: "party",
    title: "Video pozivnica",
    description: "Pozivnica koja se pjeva. Datum, mjesto i ime slavljenika u pjesmi i na ekranu, za rođendane, krštenja i vjenčanja.",
    includes: ["Detalji proslave u videu", "Spremno za grupu"],
    href: "/video-pozivnice",
    preset: { occasion: "Pozivnica (Krštenje/Vjenčanje)", package: "pozivnica" },
  },
  {
    id: "kumstvo",
    icon: "handshake",
    title: "Pitalice i najave",
    description: "Pitaj kumu ili kuma na nezaboravan način ili najavi veliku vijest obitelji. Pjesma gradi napetost, a pitanje stiže na kraju.",
    includes: ["Otkrivanje na kraju", "Video s porukom"],
    href: "/pitalica-za-kumstvo",
    preset: { occasion: "Pitalica za kumstvo", video: true },
  },
  {
    id: "tvrtke",
    icon: "briefcase",
    title: "Pjesme i jinglovi za tvrtke",
    description:
      "Pjesma za domjenak, jingle za brend ili himna tima. Kratko, pamtljivo i s imenima kolega, spremno za grupu ili društvene mreže.",
    includes: ["Jingle ili cijela pjesma", "Video za mreže", "Za domjenke i proslave"],
    href: "/izrada-jinglova",
    preset: { occasion: "Jingle za tvrtku", musicStyle: "Moderni Jingle", video: true },
  },
  {
    id: "bozic",
    icon: "gift",
    title: "Božićne i blagdanske čestitke",
    description:
      "Blagdanska pjesma s imenima i obiteljskim forama, za obiteljsku grupu ili kao poklon u zadnji tren. Stiže na mail, bez dostave i gužve, uz hitnu izradu i isti dan.",
    includes: ["Blagdanska pjesma", "Video čestitka", "Moguće isti dan"],
    href: "/bozicna-video-cestitka",
    preset: { occasion: "Blagdanska čestitka", video: true },
  },
];

/**
 * Ad links: /?prigoda=<slug> pre-fills the order form like that card's "Naruči" button (occasion + video)
 * and scrolls to it. Example: https://mojapjesma.eu/?prigoda=bozic
 */
export const PRIGODA_PARAM = "prigoda";
const byId = (id: ProductId) => products.find((p) => p.id === id)!.preset;
export const prigodaPresets: Record<string, PreselectDetail> = {
  bozic: byId("bozic"),
  rodjendan: byId("rodendan"),
  pozivnica: byId("pozivnica"),
  pitalica: byId("kumstvo"),
  tvrtke: byId("tvrtke"),
  ljubav: byId("ljubav"),
  ostalo: { video: true },
  // Recipient ads (one ad per person): open the wizard with "Za koga" already picked.
  mama: { who: "Mama" },
  tata: { who: "Tata" },
  suprug: { who: "Suprug" },
  supruga: { who: "Supruga" },
  dijete: {}, // daughter or son: the buyer types it
  baka: { who: "Baka" },
  djed: { who: "Djed" },
};
