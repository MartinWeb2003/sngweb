/**
 * What makes one song different from the next besides the arrangement and the singer (sound.ts): the concept of the
 * lyrics, the shape of the chorus, the point of view of the verse, a special musical moment and what the backing vocals
 * do. The code draws them, because Claude left to itself comes back to the same few. The ids are kept with the order
 * (gen.recipe), so a returning buyer doesn't get them again.
 */

export interface Idea {
  id: string;
  text: string;
}

/** Whole-song concepts, the thing people retell. `mood` keeps comic ones away from ballads. */
export const FRAMES: (Idea & { mood: "fun" | "soft" | "any" })[] = [
  { id: "optuznica", mood: "fun", text: "Šaljiva optužnica: nabrajaju se 'grijesi' osobe iz priče kao na sudu, a presuda je da je svi vole." },
  { id: "prijenos", mood: "fun", text: "Sportski prijenos: komentator uživo prati što osoba radi, kao da je finale." },
  { id: "upute", mood: "fun", text: "Upute za uporabu: kako se rukuje tom osobom (što voli, što nikako, kad je najbolje ne pitati)." },
  { id: "vijesti", mood: "fun", text: "Izvanredne vijesti: cijeli kvart ili grad javlja što je ta osoba opet napravila." },
  { id: "statistika", mood: "fun", text: "Godišnja statistika: navike te osobe kao dodjela nagrada (samo ono što piše u priči, bez izmišljenih brojki)." },
  { id: "poruke", mood: "fun", text: "Dopisivanje: pjesma je kao niz poruka, kratke rečenice, pitanja i odgovori." },
  { id: "molba", mood: "fun", text: "Službena molba: ekipa svečano moli tu osobu da nikad ne prestane s jednom svojom navikom." },
  { id: "legenda", mood: "fun", text: "Legenda: obična navika iz priče ispričana kao junački ep, ozbiljno do kraja." },
  { id: "svjedoci", mood: "fun", text: "Svjedoci: svaka strofa daje riječ nekom drugom iz priče tko zna istinu o toj osobi." },
  { id: "recept", mood: "any", text: "Recept: od čega je ta osoba napravljena, sastojci su stvari iz priče." },
  { id: "predmet", mood: "any", text: "Jedan predmet iz priče (kišobran, šal, auto, šalica) vodi kroz cijelu pjesmu i na kraju znači nešto više." },
  { id: "jedan-dan", mood: "any", text: "Jedan dan s tom osobom, od jutra do noći, kroz dvije ili tri male scene." },
  { id: "da-nije", mood: "any", text: "Da nje ili njega nema: što bi sve u kući, ulici ili ekipi stalo ili utihnulo." },
  { id: "pitanje", mood: "any", text: "Refren je pitanje koje se stvarno postavlja toj osobi, a zadnji refren konačno daje odgovor." },
  { id: "karta", mood: "any", text: "Karta: mjesta iz priče redom, a svako mjesto čuva jednu uspomenu." },
  { id: "poslovica", mood: "any", text: "Rečenica koju ta osoba stalno govori postaje refren i svaki put znači nešto drugo." },
  { id: "pismo", mood: "soft", text: "Pismo koje se nikad nije stiglo reći naglas: izravno, jednostavno, bez velikih riječi." },
  { id: "ruke", mood: "soft", text: "Ruke te osobe i sve što su radile (samo prema priči), od sitnice do velikog hvala." },
  { id: "prozor", mood: "soft", text: "Jedna slika koja se ne miče (prozor, svjetlo, stol, klupa) i vrijeme koje prolazi oko nje." },
  { id: "prvi-put", mood: "soft", text: "Prvi susret ili prva uspomena ispričana usporeno, a ista slika vraća se na kraju promijenjena." },
  { id: "male-stvari", mood: "soft", text: "Nitko ne piše pjesme o malim stvarima, a baš one iz priče drže sve na okupu." },
  { id: "zamjena", mood: "soft", text: "Zamjena uloga: nekad je ta osoba čuvala nas, danas mi čuvamo nju ili njega." },
];

/** Shapes for the chorus, so not every song is four even lines with the same rhyme. */
export const SHAPES: Idea[] = [
  { id: "abab", text: "Refren: 4 stiha, rima ABAB, izmjena dužih i kraćih stihova (8-6-8-6 slogova)." },
  { id: "aabb", text: "Refren: 4 stiha, rima AABB, svaki po 7 slogova, udarno." },
  { id: "kratki-kraj", text: "Refren: 5 stihova, zadnji je vrlo kratak (3 do 4 sloga) i ponavlja glavnu misao." },
  { id: "hook-2-4", text: "Refren: 4 stiha; 2. i 4. stih su isti kratki pripjev (hook) od 4 do 6 slogova koji kupac može odmah pjevati." },
  { id: "aabccb", text: "Refren: 6 kratkih stihova (5 do 6 slogova), rima AABCCB, poskočno." },
  { id: "ime-1-3", text: "Refren: 4 stiha; ime se pjeva na početku 1. i 3. stiha, rima samo na 2. i 4." },
  { id: "poklic", text: "Refren: kreće imenom i vrlo kratkim poklikom (ukupno 4 do 6 slogova), zatim 3 duža stiha, pa se poklik vrati kao zadnji stih." },
  { id: "pitanje-odgovor", text: "Refren: 4 stiha; 1. i 3. stih su pitanje ili izazov, prateći vokali kratko odgovaraju u zagradi, 2. i 4. se rimuju." },
  { id: "niz", text: "Refren: 5 stihova; 2., 3. i 4. stih počinju istom riječju, a 5. sve preokrene." },
  { id: "ponovljen", text: "Refren: 4 stiha; 1. i 3. stih su potpuno isti, 2. i 4. mijenjaju smisao." },
];

/** What the verses look at. */
export const ANGLES: Idea[] = [
  { id: "scena", text: "Strofa je jedna konkretna scena, kao kadar iz filma: gdje su, što rade, što se čuje ili miriše." },
  { id: "dokazi", text: "Strofa niže male dokaze ljubavi ili karaktera, svaki stih druga sitnica iz priče." },
  { id: "vrijeme", text: "Strofa kreće od prošlosti (kako je počelo) i završava danas." },
  { id: "obrat", text: "Strofa kreće s nečim smiješnim ili neočekivanim iz priče, a zadnji stih iznenadi emocijom." },
  { id: "citat", text: "Strofa citira nešto što ta osoba stvarno govori ili radi, pa na to odgovara." },
  { id: "dijalog", text: "Strofa je razgovor: kratka rečenica, pa odgovor, bez objašnjavanja tko govori ako je jasno." },
  { id: "mi", text: "Strofa govori u ime cijele ekipe ili obitelji ('mi'), kao kad svi za stolom pričaju istu priču." },
  { id: "nabrajanje", text: "Strofa nabraja kratko i suho, kao popis, pa zadnja stavka popisa pogodi u srce ili nasmije." },
];

/** One special moment in the whole song (never in the preview's first seconds, so it is described for the full song). */
export const TWISTS: (Idea & { mood: "fun" | "soft" | "any" })[] = [
  { id: "key-up", mood: "any", text: "the final chorus lifts a whole step higher with everybody singing" },
  { id: "acapella", mood: "fun", text: "the band stops dead and the final chorus begins with only voices and hand claps before everything crashes back" },
  { id: "half-time", mood: "fun", text: "the bridge falls into half time, heavy and slow, then a drum fill snaps back to full speed" },
  { id: "solo", mood: "any", text: "the lead instrument takes a short, singable solo that quotes the chorus melody before the bridge" },
  { id: "one-instrument", mood: "any", text: "the bridge drops to the voice and a single instrument, then rebuilds layer by layer into the biggest chorus" },
  { id: "speed-up", mood: "fun", text: "the last chorus is played like the end of a wedding, wilder and more crowded on every line" },
  { id: "crowd", mood: "fun", text: "in the bridge a crowd chants the name over nothing but drums until the band explodes back in" },
  { id: "harmony-bloom", mood: "soft", text: "the final chorus blooms into stacked harmonies while the band stays small underneath" },
  { id: "bare-end", mood: "soft", text: "after the biggest chorus everything falls away and the last line is sung alone, almost without accompaniment" },
  { id: "late-drums", mood: "soft", text: "the rhythm section holds back until the second chorus and changes the whole size of the song when it arrives" },
  { id: "counter-melody", mood: "soft", text: "in the last chorus a solo instrument sings its own counter-melody above the voice" },
  { id: "minor-bridge", mood: "any", text: "the bridge turns to a darker, unexpected harmony and the chorus after it feels like sunlight" },
];

/** What the backing vocals do. The answers themselves are written in the lyrics in parentheses. */
export const BACKINGS: (Idea & { mood: "fun" | "soft" | "any" })[] = [
  { id: "ekipa", mood: "fun", text: "a rowdy group of friends shouts the short answers back at the singer" },
  { id: "obitelj", mood: "any", text: "a slightly imperfect family group sings the ends of the chorus lines together" },
  { id: "djevojke", mood: "fun", text: "three sassy women answer the lead in tight harmony" },
  { id: "muski-zbor", mood: "any", text: "a low male group carries the ends of the lines underneath the lead" },
  { id: "jeka", mood: "soft", text: "a single distant voice echoes the last word of some lines" },
  { id: "dvoglas", mood: "soft", text: "one close second voice joins a third above, only on the chorus" },
  { id: "navijaci", mood: "fun", text: "a football-terrace crowd chants the hook with claps" },
  { id: "zbor-tiho", mood: "soft", text: "a small quiet choir hums underneath and sings words only on the last chorus" },
  { id: "sam", mood: "soft", text: "no backing group at all, only the lead voice doubled softly on the hook" },
];

export type Mood = "fun" | "soft";
export const suits = (mood: Mood) => (x: { mood: "fun" | "soft" | "any" }) => x.mood === "any" || x.mood === mood;
