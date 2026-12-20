import type { ProductId } from "./products";

export interface Landing {
  slug: string;
  navLabel: string;
  /** <title> (brand is appended by the layout template). */
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  h1: string;
  /** Part of the h1 to highlight in coral. */
  h1Highlight: string;
  subtitle: string;
  poster: string;
  posterAlt: string;
  bubbles: [string, string];
  defaultOccasion: string;
  defaultVideo: boolean;
  /** Service tile shown first in the showcase. */
  product: ProductId;
}

/** Programmatic SEO landing pages. Each one is a route in src/app/<slug>/page.tsx. */
export const landings: Landing[] = [
  {
    slug: "poklon-za-rodendan",
    navLabel: "Pjesma za rođendan",
    metaTitle: "Poklon za rođendan: personalizirana rođendanska pjesma i video čestitka",
    metaDescription:
      "Originalan poklon za rođendan: pjesma s imenom slavljenika, godinama i internim forama, uz animiranu video čestitku za WhatsApp. Poslušaj je besplatno prije plaćanja, isporuka i isti dan.",
    keywords: ["poklon za rođendan", "originalan poklon za rođendan", "poklon pjesma za rođendan", "rođendanska pjesma s imenom"],
    h1: "Rođendanska pjesma s njegovim imenom i vašim forama",
    h1Highlight: "njegovim imenom",
    subtitle:
      "Umjesto još jedne čestitke, pošalji pjesmu u kojoj se spominju njegove godine, ekipa, fešte i gafovi. Pusti je na proslavi ili pošalji u obiteljsku grupu kao animiranu video čestitku.",
    poster: "/samples/rodendan-ivan.webp",
    posterAlt: "Rođendanska video čestitka za Ivana u obiteljskom chatu",
    bubbles: ["Ivane, Ivane, sretan ti rođendan!", "Sto godina živio!"],
    defaultOccasion: "Rođendan",
    defaultVideo: true,
    product: "rodendan",
  },
  {
    slug: "video-pozivnice",
    navLabel: "Animirane video pozivnice",
    metaTitle: "Animirana video pozivnica s pjesmom: rođendan, krštenje, vjenčanje",
    metaDescription:
      "Animirana video pozivnica s originalnom pjesmom i tekstom na ekranu. Za rođendan, krštenje, vjenčanje ili pitalicu za kumstvo. Šalješ je na WhatsApp i Viber. Poslušaj je besplatno prije plaćanja.",
    keywords: ["animirana video pozivnica", "video pozivnica za rođendan", "pozivnica za krštenje video", "video pozivnica za vjenčanje"],
    h1: "Animirana video pozivnica koju gosti zapravo pogledaju",
    h1Highlight: "zapravo pogledaju",
    subtitle:
      "Pozivnica s originalnom pjesmom i tekstom na ekranu: ime, datum, vrijeme i mjesto otpjevani i ispisani. Šalješ je jednim klikom na WhatsApp, Viber i Instagram.",
    poster: "/samples/najava-baka-i-dida.webp",
    posterAlt: "Video najava u obiteljskom chatu s tekstom pjesme",
    bubbles: ["Mama, tata… imamo vam nešto za reći", "Bit ćete BAKA I DIDA!"],
    defaultOccasion: "Pozivnica (Krštenje/Vjenčanje)",
    defaultVideo: true,
    product: "pozivnica",
  },
  {
    slug: "video-pozivnica-krstenje",
    navLabel: "Video pozivnica za krštenje",
    metaTitle: "Video pozivnica za krštenje s pjesmom",
    metaDescription:
      "Nježna animirana video pozivnica za krštenje s pjesmom i imenom djeteta. Datum, crkva i proslava na ekranu, spremno za WhatsApp i Viber. Poslušaj besplatno prije plaćanja.",
    keywords: ["pozivnica za krštenje video", "video pozivnica krštenje", "pozivnica za krštenje", "pjesma za krštenje"],
    h1: "Video pozivnica za krštenje s pjesmom za vaše malo sunce",
    h1Highlight: "vaše malo sunce",
    subtitle:
      "Nježna pjesma s imenom djeteta, a na ekranu datum, crkva i mjesto proslave. Pošalji je obitelji i kumovima u par sekundi.",
    poster: "/samples/najava-baka-i-dida.webp",
    posterAlt: "Primjer obiteljske video najave s pjesmom",
    bubbles: ["Malo srce kuca…", "Vidimo se na krštenju!"],
    defaultOccasion: "Pozivnica (Krštenje/Vjenčanje)",
    defaultVideo: true,
    product: "pozivnica",
  },
  {
    slug: "pitalica-za-kumstvo",
    navLabel: "Pitalica za kumstvo",
    metaTitle: "Pitalica za kumstvo: pjesma i video kojim pitaš kuma ili kumu",
    metaDescription:
      "Originalna pitalica za kumstvo: pjesma i animirani video kojim pitaš \"Hoćeš li nam biti kum/kuma?\". S vašim imenima i uspomenama, spremno za WhatsApp. Poslušaj besplatno prije plaćanja.",
    keywords: ["pitalica za kumstvo", "kako pitati kuma", "hoćeš li mi biti kuma", "pitalica za kumu"],
    h1: "Pitaj kuma ili kumu pjesmom koju neće moći odbiti",
    h1Highlight: "neće moći odbiti",
    subtitle:
      "Pjesma o vašem prijateljstvu, zajedničkim zgodama i velikom pitanju na kraju refrena. Pošalji je kao video ili je pusti uživo i snimi reakciju.",
    poster: "/samples/najava-baka-i-dida.webp",
    posterAlt: "Video pitalica u chatu s tekstom pjesme",
    bubbles: ["Imamo jedno pitanje za tebe…", "Hoćeš li nam biti KUMA?!"],
    defaultOccasion: "Pitalica za kumstvo",
    defaultVideo: true,
    product: "kumstvo",
  },
  {
    slug: "bozicna-video-cestitka",
    navLabel: "Božićna video čestitka",
    metaTitle: "Božićna video čestitka s pjesmom: poklon u zadnji tren",
    metaDescription:
      "Personalizirana božićna video čestitka s pjesmom za obitelj, prijatelje ili kolege. Digitalni poklon u zadnji tren, bez dostave. Isporuka i isti dan.",
    keywords: ["božićna video čestitka", "personalizirana video čestitka", "poklon u zadnji tren", "božićni poklon za obitelj"],
    h1: "Božićna video čestitka s pjesmom samo za vašu obitelj",
    h1Highlight: "samo za vašu obitelj",
    subtitle:
      "Digitalni poklon u zadnji tren, bez dostave i gužve u dućanima. Pjesma s imenima, obiteljskim tradicijama i blagdanskim forama, spremna za obiteljsku grupu.",
    poster: "/samples/bozic-dolazis-li.webp",
    posterAlt: "Primjer video čestitke u obiteljskom chatu",
    bubbles: ["Sretan Božić, familijo!", "Ovo je najbolji poklon ikad"],
    defaultOccasion: "Blagdanska čestitka",
    defaultVideo: true,
    product: "bozic",
  },
  {
    slug: "izrada-jinglova",
    navLabel: "Izrada jinglova",
    metaTitle: "Izrada jinglova za tvrtke, lokale i događaje",
    metaDescription:
      "Izrada jinglova na hrvatskom: kratka pjesmica s imenom tvrtke, lokala ili događaja za Instagram, radio ili video. Brzo, povoljno i bez komplikacija.",
    keywords: ["izrada jinglova", "reklamni jingle cijena", "jingle za tvrtku", "jingle za lokal"],
    h1: "Jingle koji ljudi pjevuše i nakon što ugase mobitel",
    h1Highlight: "pjevuše",
    subtitle:
      "Kratka i pamtljiva pjesmica s imenom tvoje tvrtke, lokala ili događaja. Za Instagram Reels, TikTok, radio ili video na ulazu.",
    poster: "/samples/jingle-petra.webp",
    posterAlt: "Primjer veselog jinglea s tekstom u chatu",
    bubbles: ["Bip bip, Petra vozi!", "Ovaj refren ne mogu izbaciti iz glave"],
    defaultOccasion: "Jingle za tvrtku",
    defaultVideo: false,
    product: "tvrtke",
  },
];

export const getLanding = (slug: string) => {
  const l = landings.find((x) => x.slug === slug);
  if (!l) throw new Error(`Unknown landing page: ${slug}`);
  return l;
};
