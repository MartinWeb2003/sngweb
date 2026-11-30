import type { sampleFilters } from "./site";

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
  sampleFilter: (typeof sampleFilters)[number]["id"];
  /** Short SEO copy block between the hero and the samples. */
  intro: { heading: string; paragraphs: string[]; ideas: string[] };
}

/** Programmatic SEO landing pages. Each one is a route in src/app/<slug>/page.tsx. */
export const landings: Landing[] = [
  {
    slug: "poklon-za-rodendan",
    navLabel: "Pjesma za rođendan",
    metaTitle: "Poklon za rođendan: personalizirana rođendanska pjesma i video čestitka",
    metaDescription:
      "Originalan poklon za rođendan: pjesma s imenom slavljenika, godinama i internim forama, uz animiranu video čestitku za WhatsApp. Već od 15 €, isporuka i isti dan.",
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
    sampleFilter: "rodendani",
    intro: {
      heading: "Poklon pjesma za rođendan koji se pamti",
      paragraphs: [
        "Najbolji rođendanski pokloni su osobni. Pjesma po narudžbi spaja ono što slavljenik voli: njegovo ime na refrenu, mjesto odakle je, posao, hobije i one interne fore koje razumije samo vaša ekipa.",
        "Odaberi stil: veselo i zabavno za roast s prijateljima, emotivnu baladu za mamu ili baku, tamburaški za obiteljsku feštu ili dječju pjesmicu za najmlađe.",
      ],
      ideas: ["30. rođendan prijatelja (roast)", "50. rođendan mame ili tate", "Dječji rođendan s imenom", "Rođendan dečka ili cure", "Imendan (Ivan, Marija, Ana…)"],
    },
  },
  {
    slug: "video-pozivnice",
    navLabel: "Animirane video pozivnice",
    metaTitle: "Animirana video pozivnica s pjesmom: rođendan, krštenje, vjenčanje",
    metaDescription:
      "Animirana video pozivnica s originalnom pjesmom i tekstom na ekranu. Za rođendan, krštenje, vjenčanje ili pitalicu za kumstvo. Šalješ je na WhatsApp i Viber. 30 €.",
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
    sampleFilter: "pozivnice",
    intro: {
      heading: "Glazbena pozivnica umjesto obične slike",
      paragraphs: [
        "Tiskane i statične pozivnice svi preskoče. Kratki video s pjesmom u kojoj se spominju slavljenik, datum i mjesto gosti pogledaju do kraja i proslijede dalje.",
        "U priču upiši datum, vrijeme, adresu i dress code, a mi to pretvaramo u refren koji se pamti. Video stiže kao MP4 u uspravnom formatu, spreman za grupe.",
      ],
      ideas: ["Pozivnica za rođendan", "Pozivnica za krštenje", "Pozivnica za vjenčanje", "Najava trudnoće ili spola bebe", "Pitalica za kumstvo"],
    },
  },
  {
    slug: "video-pozivnica-krstenje",
    navLabel: "Video pozivnica za krštenje",
    metaTitle: "Video pozivnica za krštenje s pjesmom",
    metaDescription:
      "Nježna animirana video pozivnica za krštenje s pjesmom i imenom djeteta. Datum, crkva i proslava na ekranu, spremno za WhatsApp i Viber. 30 €.",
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
    sampleFilter: "pozivnice",
    intro: {
      heading: "Pozivnica za krštenje koju će baka spremiti zauvijek",
      paragraphs: [
        "Krštenje je obiteljski dan, a video pozivnica s pjesmom postaje uspomena koju roditelji, bake i djedovi čuvaju godinama.",
        "Odaberi emotivnu baladu ili dječju pjesmicu, upiši ime djeteta, datum, crkvu i mjesto ručka. Ostalo prepusti nama.",
      ],
      ideas: ["Pozivnica za krštenje", "Zahvala kumovima", "Najava dolaska bebe", "Prvi rođendan"],
    },
  },
  {
    slug: "pitalica-za-kumstvo",
    navLabel: "Pitalica za kumstvo",
    metaTitle: "Pitalica za kumstvo: pjesma i video kojim pitaš kuma ili kumu",
    metaDescription:
      "Originalna pitalica za kumstvo: pjesma i animirani video kojim pitaš \"Hoćeš li nam biti kum/kuma?\". S vašim imenima i uspomenama, spremno za WhatsApp. 30 €.",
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
    sampleFilter: "pozivnice",
    intro: {
      heading: "Najoriginalnija pitalica za kumstvo",
      paragraphs: [
        "Pitanje za kumstvo zaslužuje više od poruke. Pjesma u kojoj se spominju vaše uspomene, putovanja i interne fore, a na kraju veliko pitanje, idealna je za snimanje reakcije.",
        "Odaberi emotivnu baladu ako želiš suze ili veseli pop ako želiš smijeh. Za vjenčanje, krštenje ili krizmu.",
      ],
      ideas: ["Pitalica za kumu na vjenčanju", "Pitalica za kuma na krštenju", "Pitalica za krizmanog kuma", "Pitalica za djeveruše"],
    },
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
    poster: "/samples/rodendan-ante.webp",
    posterAlt: "Primjer video čestitke u obiteljskom chatu",
    bubbles: ["Sretan Božić, familijo!", "Ovo je najbolji poklon ikad"],
    defaultOccasion: "Blagdanska čestitka",
    defaultVideo: true,
    sampleFilter: "sve",
    intro: {
      heading: "Poklon u zadnji tren koji ne izgleda kao poklon u zadnji tren",
      paragraphs: [
        "Ne stigneš kupiti poklon? Video čestitka s pjesmom stiže na mail, bez dostave i čekanja. Uz hitnu izradu, i isti dan.",
        "Idealno za obitelj u inozemstvu, baku i djeda, kolege na poslu ili tvrtku koja želi čestitati klijentima.",
      ],
      ideas: ["Čestitka za obitelj", "Za baku i djeda", "Za rodbinu u inozemstvu", "Poslovna čestitka klijentima", "Sv. Nikola za djecu"],
    },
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
    sampleFilter: "jinglovi",
    intro: {
      heading: "Reklamni jingle bez agencijskih cijena",
      paragraphs: [
        "Dobar jingle ima ime na refrenu, jednostavnu melodiju i jednu poruku. Kafić, pekara, salon, apartmani ili OPG: opiši što radiš i kome se obraćaš, a mi slažemo kratku pjesmicu koja se pamti.",
        "Za veće projekte (više verzija, radio spot, prava korištenja) javi nam se mailom i dogovorit ćemo ponudu.",
      ],
      ideas: ["Jingle za kafić ili restoran", "Jingle za salon ili teretanu", "Jingle za apartmane", "Himna za tim ili udrugu", "Jingle za event ili festival"],
    },
  },
];

export const getLanding = (slug: string) => {
  const l = landings.find((x) => x.slug === slug);
  if (!l) throw new Error(`Unknown landing page: ${slug}`);
  return l;
};
