import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { siteConfig } from "@/config/site";
import { cleanStory, packageOfRow } from "@/config/packages";
import { formatDateHr, orDefault } from "./order";
import { DIRECTED, DIRECTIONS, otherSound, recipeOf, shortlist, soundOf, tempoOf, type Shortlist, type Version } from "./sound";
import { countOrders, dbEnabled, earlierSongs, type GenState, type OrderRow } from "./db";

/**
 * Automatic songs. Claude writes the lyrics (opening on the chorus with the name), Runware's ACE-Step 1.5 XL
 * makes a ~45 s preview from the chorus + first verse (no intro, the name is sung in the first second), and after payment the same preview is extended into the full song,
 * so the paid song starts with exactly what the buyer heard.
 *
 * Off unless ANTHROPIC_API_KEY and RUNWARE_API_KEY are set (and GENERATION_ENABLED isn't "false"); then orders
 * use the manual preview from /admin as before.
 */

export const genEnabled = () =>
  siteConfig.preview.enabled &&
  siteConfig.preview.auto &&
  process.env.GENERATION_ENABLED !== "false" &&
  !!process.env.ANTHROPIC_API_KEY &&
  !!process.env.RUNWARE_API_KEY &&
  !!process.env.ORDER_CONFIRM_SECRET &&
  dbEnabled();

/** Previews per e-mail address per day, and automatic previews per day overall (env GEN_DAILY_CAP). */
export const PER_EMAIL_DAILY = 3;
const dailyCap = () => Number(process.env.GEN_DAILY_CAP) || 300;

const dayStart = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

/** Whether today's overall cap still allows an automatic preview (fails open if the count can't be read). */
export async function underDailyCap() {
  const n = await countOrders(`created_at=gte.${dayStart()}&gen=not.is.null`);
  return n < 0 || n < dailyCap();
}

/** Automatic previews this e-mail address already got today. */
export async function previewsToday(email: string) {
  const n = await countOrders(`created_at=gte.${dayStart()}&gen=not.is.null&customer_email=eq.${encodeURIComponent(email)}`);
  return Math.max(0, n);
}

/* ───────────────────────── lyrics (Claude) ───────────────────────── */

const TAGS = {
  type: "object",
  description: "One word for how each section is performed in this version, matching the brief. verse2 = later verses, final = the last chorus.",
  properties: Object.fromEntries(DIRECTED.map((k) => [k, { type: "string", enum: DIRECTIONS }])),
  required: DIRECTED,
  additionalProperties: false,
} as const;

const VERSION = {
  type: "object",
  properties: {
    production: { type: "string", description: "The id of the production from the list in the message." },
    voice: { type: "string", description: "The id of the singer from the list in the message." },
    brief: {
      type: "string",
      description: "The music brief in English for this version, 550 to 850 characters, written as the system prompt explains.",
    },
    arc: {
      type: "string",
      description: "One or two sentences in English about the whole song after the first verse: the production's special moment from the list, the bridge and the last chorus. Max 300 characters.",
    },
    directions: TAGS,
  },
  required: ["production", "voice", "brief", "arc", "directions"],
  additionalProperties: false,
} as const;

const LYRICS_SCHEMA = {
  type: "object",
  properties: {
    core: {
      type: "string",
      description: "Na hrvatskom, jedna rečenica: što je u ovoj priči istina samo o ovoj osobi i što slušatelj treba osjetiti na kraju.",
    },
    hooks: {
      type: "array",
      items: { type: "string" },
      description: "Tri stvarno različite ideje za glavni stih refrena (s imenom), od kojih će se jedna pjevati cijelu večer.",
    },
    frame: { type: "string", description: "Id ideje za pjesmu s popisa koju koristiš, ili prazno ako nijedna ne paše priči." },
    title: { type: "string", description: "Kratak naslov pjesme na hrvatskom, konkretan i pamtljiv, iz priče ili refrena." },
    name_accusative: {
      type: "string",
      description:
        "The recipient's name exactly as the buyer wrote it, only in the Croatian accusative, as it stands after 'Pjesma za': Ljerka → Ljerku, Marko → Marka, baka Mara → baku Maru, Ana i Ivan → Anu i Ivana, Ines → Ines. Nothing else added.",
    },
    preview_lyrics: {
      type: "string",
      description:
        "Starts DIRECTLY with '[chorus]' (no intro): 4 to 6 short lines, the name sung in the very first line. Then '[verse]' with 4 lines full of the buyer's own details.",
    },
    rest_lyrics: {
      type: "string",
      description:
        "The rest of the song after the first chorus and first verse. Fast songs: [pre-chorus], [chorus], [verse], [pre-chorus], [bridge], [chorus], [outro]. Slow songs: [chorus], [verse], [bridge], [chorus], [outro].",
    },
    mini_rest_lyrics: { type: "string", description: "Short ending for a 75 s version, after the first chorus and verse: the [chorus] again and an [outro] line." },
    custom_bpm: { type: "integer", description: "Typical tempo of the style the buyer typed, 0 when they didn't type one." },
    version_a: VERSION,
    version_b: VERSION,
  },
  required: ["core", "hooks", "frame", "title", "name_accusative", "preview_lyrics", "rest_lyrics", "mini_rest_lyrics", "custom_bpm", "version_a", "version_b"],
  additionalProperties: false,
} as const;

const SYSTEM = `Ti si tekstopisac i producent za "moja pjesma": pišeš personalizirane pjesme na hrvatskom (rođendani, obljetnice, vjenčanja, pozivnice) koje zatim pjeva glazbeni model ACE-Step. Ljudi koji naruče drugu ili treću pjesmu moraju dobiti nešto posve novo, a prvi stih mora pogoditi osobu o kojoj je pjesma.

# KAKO PIŠEŠ TEKST

Prvo u core zapiši što je istina samo o ovoj osobi, pa u hooks smisli tri različite ideje za refren i odaberi najjaču. Dobar refren prolazi test zamjene: ako bi s drugim imenom vrijedio za bilo koga, baci ga.

- Pokaži, ne objašnjavaj. "Zora je brižna baka" nije stih. "Jedi, kažeš, jedi, tanjur nema dna" jest. Pridjevi poput draga, divna, posebna, najbolja i riječi poput ljubav, sreća, srce gotovo uvijek znače da nedostaje slika.
- Piši kako ljudi govore: kratke rečenice, stvarni izrazi, poneko pitanje, naredba, uzvik ili replika. Vrlo kratak stih od 2 do 4 sloga na pravom mjestu udari jače od dugog.
- Pjesma ide nekamo. Druga strofa donosi nešto novo, prijelaz (bridge) okrene pogled: smiješna pjesma tu iznenadi emocijom, a nježna jednom sitnicom nasmije. Zadnji refren smije promijeniti jedan stih da dobije novi smisao. Zadnji stih pjesme je poanta ili štos, nikad pozdrav.
- Humor dolazi iz istine u priči i izgovara se potpuno ozbiljno. Nikad ne vrijeđa i ne dira izgled, bolest ni novac osim ako se kupac s time sam šali.
- Drži se jedne slike kroz cijelu pjesmu umjesto da u svakoj strofi krene nova usporedba.
- Rime su čiste ili dobre asonance i nikad ne iskrivljuju rečenicu, red riječi ni naglasak. Ako rima traži neprirodnu rečenicu, promijeni rimu. Svaki stih mora biti gramatički ispravan i smislen kad se pročita naglas.
- Ništa ne izmišljaj o osobi (mjesta, događaje, brojke, imena, godine, tko je tu, tko nije živ). Opće slike su u redu. Ako je priča kratka, produbi ono što piše umjesto da dodaješ činjenice.
- Pazi na rod i odnos: tko pjeva kome mora biti jasno i isto do kraja. Pjesma je dar pa kupac govori osobi, osim ako ideja traži drukčije. Oba pjevača (version_a i version_b) pjevaju isti tekst, zato izbjegni oblike koji otkrivaju rod pjevača ako ga priča ne otkriva.
- Istrošeno i zabranjeno: "ovo je tvoj dan", "sretan dan", "srce pjeva", "cijeli svijet", "sunce sja", "zvijezda na nebu", "uz tebe sve je lakše", "hvala za svaki dan", "neka ti se želje ispune", rime dan/znam/sam i tebe/mene. "Sretan rođendan" smije doći najviše jednom u cijeloj pjesmi.
- Prirodan hrvatski bez engleskih riječi, osim ako ih kupac koristi. Bez crtica (– ili —) i emojija. Ako je kraj jasan iz priče (Dalmacija, Zagorje, Slavonija), smiješ dodati poneku domaću riječ, ali ne glumi dijalekt.

# PJEVLJIVOST (inače model žuri i guta riječi)

- Stihovi imaju 5 do 9 slogova, nikad više od 10; namjerno kratki udarni stihovi smiju imati 2 do 4. Stihovi koji se rimuju imaju isti ili gotovo isti broj slogova.
- Refren ima 4 do 6 stihova i najviše 44 sloga, strofa 4 stiha, [pre-chorus] 2 stiha, [bridge] 2 do 4, [outro] 1 do 2. Jedan stih je jedan dah.
- Izbjegavaj gomilanje suglasnika i duge složenice; brojeve piši slovima.
- IME se mora jasno čuti: u prvom stihu, na POČETKU stiha i odvojeno zarezom ("Ana, opet kasniš"), nikad odmah iza riječi koja završava istim ili sličnim glasom ("rođendan Ana" se stopi). Piši ga točno kako ga je kupac napisao, a u drugim padežima pravilno.
- Prateći vokali idu u zagradu na kraj stiha i kratki su (1 do 4 sloga): "Dario, guraj ga, guraj (guraj!)". Najviše dva u refrenu i jedan u strofi, samo ako paše zvuku. Nikad u prvom stihu ako bi prekrili ime. U tihim baladama jeka zadnje riječi ili ništa.
- Oznake sekcija su samo [verse], [chorus], [pre-chorus], [bridge], [outro], bez ikakvih dodataka. Nikad [intro].
- Pjesma POČINJE ODMAH refrenom: preview_lyrics ([chorus] pa [verse]) je besplatni pregled od oko ${siteConfig.preview.seconds} sekundi. Ime je u prvoj sekundi, a u strofi su najosobnije sitnice iz priče.
- Broj stihova za rest_lyrics piše uz svaku produkciju. Uzmi onaj uz sporiju od dvije odabrane i drži ga se, inače pjesma ostane prazna ili se reže.
- Video pozivnica: refren poziva goste i spominje slavljenika; datum, sat i mjesto iz priče pjevaju se u strofama.

# DVIJE VERZIJE

Isti tekst dobiva dva zvuka. Kupac ih sluša jedan za drugim i bira, pa moraju zvučati kao dvije različite pjesme. Popisi su izvučeni nasumično: za version_a uzmi PRVU produkciju i PRVOG pjevača, za version_b DRUGU produkciju i sljedećeg pjevača ISTOG spola (ili duet; ako je prvi duet ili dječja grupa, bilo kojeg sljedećeg). Obje moraju imati isti ili susjedni tempo (sporo, srednje, brzo), jer pjevaju isti tekst. Preskoči samo ono što se zaista kosi s pričom, prigodom ili tekstom (klupska glazba za tužnu priču) i tada uzmi sljedeće na popisu.

# GLAZBENI OPIS (brief, na engleskom)

Piši ga kao producent koji studijskim glazbenicima objašnjava baš OVU pjesmu, u punim rečenicama, 550 do 850 znakova, ovim redom:
1. Žanr i jedna rečenica o prizoru: tko pjeva kome i što se događa u ovoj priči.
2. Pjevač: "Female lead vocal" ili "Male lead vocal" ("Male and female lead vocals" za duet), dob, boja glasa s popisa, "clear Croatian diction", pa "sings like ..." s usporedbom koja paše priči i kako se izvedba mijenja između strofe i refrena.
3. Instrumenti s ulogama i mjestom: što nosi ritam, što odgovara na krajevima stihova, što se pojavi tek u refrenu. Drži se zvuka odabrane produkcije i dodaj jednu neočekivanu, a uvjerljivu boju iz priče.
4. Prateći vokali prema prijedlogu uz produkciju (isti kao zagrade u tekstu).
5. Dinamika: što ostane u strofi, a što se otvori u refrenu. (U directions za svaku sekciju odaberi samo jednu riječ s popisa.)
6. Na kraju ugođaj i miks ("comedic but musically serious", "radio-ready mix", "raw live room" i slično, što paše).

Primjer razine detalja (ne prepisuj ga):
"Funny Croatian Balkan pop-folk song. A proud mother reads out her year in review from her phone like an award ceremony. Female lead vocal, 50 to 55 years old, strong and theatrical, clear Croatian diction, sings like she is scolding and bragging at the same time: half sung and dry in the verses, triumphant and loud in the chorus. Accordion and punchy drums drive the song, clarinet runs answer the ends of the lines, tamburica chops the offbeat, handclaps arrive only in the chorus. Female backing vocals answer back like nosy neighbours. The verse stays small and bossy, the chorus opens wide in major. Catchy singalong, comedic but musically serious, radio-ready mix."

U opisu nikad: tempo u BPM, tonalitet, imena stvarnih izvođača ili pjesama, uvod ili instrumenti prije glasa, proturječni zvukovi, zvučni efekti, izgovoreni dijelovi. Ne ponavljaj u oba opisa iste riječi, a "warm", "heartfelt", "gentle" i "joyful" izbjegavaj jer od njih sve pjesme zvuče isto.
Ako je kupac sam upisao stil, oba opisa drže se točno tog stila, ali s dva različita pristupa (npr. akustično i s punim bendom). Ako je naveo izvođača ili pjesmu, opiši zvuk općenito, bez imena.`;

/** Croatian syllables ≈ vowels, plus syllabic r (prst, vrt, trčati). */
export function syllables(line: string) {
  const w = line.toLowerCase().replace(/[^a-zčćšžđ ]/g, " ");
  const vowels = (w.match(/[aeiou]/g) ?? []).length;
  const syllabicR = (w.match(/(^|[^aeiou])r(?=[^aeiou ]|$)/g) ?? []).length;
  return vowels + syllabicR;
}

/** The sung lines; answers of the backing vocals in parentheses are sung over the others, so they don't count. */
const lyricLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/\([^)]*\)/g, "").trim())
    .filter((l) => l && !l.startsWith("["));

/** Worn-out phrases that make every song sound the same. */
const WORN = /ovo je tvoj dan|sretan (ti )?dan\b|srce (mi |ti )?pjeva|cijeli svijet|sunce (ti |nam )?sja|zvijezda na nebu|sve je lakše|za svaki dan|želje (se )?ispun/i;

/** The text of the first [tag] section (up to the next section tag). */
export function section(text: string, tag: string) {
  const m = text.match(new RegExp(`\\[${tag}[^\\]]*\\]([\\s\\S]*?)(?=\\n\\s*\\[|$)`, "i"));
  return m ? m[1] : "";
}

/** Drops an intro (or anything) before the first sung section, so the preview opens on the name. */
export const noIntro = (preview: string) => preview.replace(/^[\s\S]*?(?=\[(chorus|verse))/i, "").trim();

/** What makes lyrics hard to sing or worn out, as feedback for one rewrite (empty when fine). */
export function lyricProblems(preview: string, rest: string, name = "") {
  const out: string[] = [];
  const all = `${preview}\n${rest}`;
  const chorus = lyricLines(section(preview, "chorus"));
  const verse = lyricLines(section(preview, "verse"));
  if (!verse.length) out.push("preview_lyrics mora nakon refrena imati [verse] od 4 stiha s detaljima iz priče.");
  if (verse.length > 4) out.push(`Strofa u preview_lyrics ima ${verse.length} stihova, smije najviše 4.`);
  const total = chorus.reduce((a, l) => a + syllables(l), 0);
  if (chorus.length > 6) out.push(`Refren u preview_lyrics ima ${chorus.length} stihova, smije najviše 6.`);
  if (total > 48) out.push(`Refren ima ${total} slogova, smije najviše 44.`);
  const long = lyricLines(all).filter((l) => syllables(l) > 10);
  if (long.length) out.push(`Ovi stihovi imaju više od 10 slogova, skrati ih: ${long.slice(0, 6).map((l) => `"${l}"`).join(", ")}.`);
  const first = name.trim().split(/\s+/).at(-1)?.slice(0, 3).toLowerCase();
  if (first && chorus.length && !chorus[0].toLowerCase().includes(first)) out.push("Ime se mora pjevati u prvom stihu refrena.");
  const worn = lyricLines(all).filter((l) => WORN.test(l));
  if (worn.length) out.push(`Istrošene fraze zamijeni konkretnom slikom iz priče: ${[...new Set(worn)].slice(0, 4).map((l) => `"${l}"`).join(", ")}.`);
  if ((all.match(/sretan (ti )?rođendan/gi) ?? []).length > 2) out.push('"Sretan rođendan" se ponavlja previše.');
  return out;
}

/** Orders whose lyrics were written before the sound catalogue (sound.ts): their prompt still needs these. */
const OLD_VOCAL_STYLE =
  "natural human vocal phrasing, relaxed unhurried delivery, breaths and short pauses between lines, every word sung clearly, expressive dynamics, warm emotional performance, clear Croatian diction";
const OLD_NEGATIVE =
  "rushed vocals, skipped words, mumbled lyrics, slurred words, robotic voice, heavy autotune, monotone flat delivery, spoken word, rap, distorted vocals";

/** Sung lines that fill the full song after the preview, by tempo (measured: about two bars a line, 5 s in slow songs). */
const restLines = (row: OrderRow, bpm: number) => Math.round((fullSeconds(row) - siteConfig.preview.seconds - 15) / Math.min(5, 480 / bpm));

type Earlier = Awaited<ReturnType<typeof earlierSongs>>;

function brief(row: OrderRow, list: Shortlist, earlier: Earlier) {
  const pkg = packageOfRow(row);
  const long = { ...row, package: pkg?.id === "mini" ? "pjesma" : row.package };
  return [
    `Prigoda: ${orDefault(row.occasion ?? "")}`,
    `Ime u pjesmi: ${row.recipient_name}`,
    `Stil glazbe koji je kupac odabrao: ${orDefault(row.music_style ?? "")}`,
    row.event_date ? `Datum proslave: ${formatDateHr(row.event_date)}` : "",
    pkg?.id === "pozivnica" ? "Vrsta: video pozivnica" : "",
    `\nPriča kupca (pitanja i odgovori):\n${cleanStory(row.story)}`,
    list.custom ? `\nKupac je sam upisao stil glazbe: "${list.custom}". Oba opisa pišeš za taj stil, a tempo stavi u custom_bpm. Produkcije ispod služe samo za ideje.` : "",
    `\nProdukcije:\n${list.productions
      .map((p) => `- ${p.id} (${tempoOf(p)}): paše za: ${p.fits}. Zvuk: ${p.sound} Prateći vokali: ${p.backing.text}. Poseban trenutak (za arc): ${p.twist.text}. Stihova u rest_lyrics: oko ${restLines(long, (p.bpm[0] + p.bpm[1]) / 2)}.`)
      .join("\n")}`,
    `\nPjevači:\n${list.voices.map((v) => `- ${v.id}: ${v.sound}`).join("\n")}`,
    `\nIdeje za pjesmu (uzmi onu koja najbolje nosi OVU priču i vrati njezin id u frame):\n${list.frames.map((f) => `- ${f.id}: ${f.text}`).join("\n")}`,
    `\nOblik za ovu pjesmu:\n- ${list.shape.text}\n- ${list.angle.text}`,
    earlier.length
      ? `\nIsti kupac već ima ove pjesme. Nova mora biti posve drugačija: druga ideja, drugi oblik refrena, druge slike i rime, drugi zvuk, ništa se ne ponavlja:\n${earlier.map((e) => `- "${e.title}": ${e.chorus} | zvuk: ${e.sound}`).join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

let anthropic: Anthropic | null = null;
const EFFORT = (process.env.LYRICS_EFFORT || "medium") as "low" | "medium" | "high";

/** One Claude call: title, lyrics split into preview / rest, and the briefs for both versions. The seed decides the shortlist. */
export async function writeLyrics(row: OrderRow, seed: number) {
  anthropic ??= new Anthropic();
  // A returning buyer gets other arrangements, singers and ideas than last time.
  const earlier = await earlierSongs(row).catch(() => []);
  const list = shortlist(seed, { style: row.music_style, occasion: row.occasion, story: row.story }, earlier.flatMap((e) => e.used));
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: brief(row, list, earlier) }];
  let out = await ask(messages);
  // Too dense to sing cleanly, or worn out: one rewrite with the exact problems (rare, costs one more call).
  const problems = lyricProblems(out.parsed.preview_lyrics ?? "", out.parsed.rest_lyrics ?? "", row.recipient_name);
  if (problems.length) {
    messages.push({ role: "assistant", content: out.raw }, { role: "user", content: `Prije pjevanja ispravi:\n- ${problems.join("\n- ")}\nOstalo ostavi kako je i vrati cijeli JSON ponovno.` });
    out = await ask(messages).catch(() => out);
  }
  const { version_a, version_b, custom_bpm, frame } = out.parsed;
  const sound = soundOf(seed, list, { ...version_a, custom_bpm });
  const alt = otherSound(list, sound, { ...version_b, custom_bpm });
  return {
    lyrics: { ...clean(out.parsed), name_acc: accusative(row.recipient_name, out.parsed.name_accusative), ...sound, recipe: recipeOf(list, frame, [sound, alt]) },
    alt,
  };
}

async function ask(messages: Anthropic.Beta.BetaMessageParam[]) {
  const res = await anthropic!.beta.messages.create({
    model: "claude-opus-5-6",
    max_tokens: 16_000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: EFFORT, format: { type: "json_schema", schema: LYRICS_SCHEMA } },
    system: SYSTEM,
    messages,
  });
  if (res.stop_reason === "refusal") throw new Error("lyrics refused");
  if (res.stop_reason === "max_tokens") throw new Error("lyrics cut off");
  const raw = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  return { raw, parsed: JSON.parse(raw) as Lyrics };
}

/** Claude's accusative, but only when it is plainly the same name (same words, same beginnings). */
export function accusative(name: string, acc?: string) {
  const a = acc?.trim().split(/\s+/) ?? [];
  const n = name.trim().split(/\s+/);
  const same = a.length === n.length && n.every((w, i) => {
    const stem = Math.max(1, Math.min(3, w.length - 2));
    return a[i].slice(0, stem).toLowerCase() === w.slice(0, stem).toLowerCase() && Math.abs(a[i].length - w.length) <= 3;
  });
  return same ? a.join(" ") : undefined;
}

interface Lyrics {
  title: string;
  name_accusative?: string;
  frame?: string;
  custom_bpm?: number;
  preview_lyrics: string;
  rest_lyrics: string;
  mini_rest_lyrics: string;
  version_a: Version;
  version_b: Version;
}

function clean(out: Lyrics) {
  if (!out.preview_lyrics?.trim() || !out.rest_lyrics?.trim()) throw new Error("empty lyrics");
  return {
    title: out.title.trim().slice(0, 120),
    preview_lyrics: noIntro(out.preview_lyrics.trim()),
    rest_lyrics: out.rest_lyrics.trim(),
    mini_rest_lyrics: out.mini_rest_lyrics.trim(),
  };
}

/* ───────────────────────── music (Runware, ACE-Step 1.5 XL) ───────────────────────── */

const RUNWARE_URL = "https://api.runware.ai/v1";
const MODEL = () => process.env.RUNWARE_MODEL || "runware:ace-step@v1.5-xl-sft";
/** How strongly the continuation may change the region it writes (Runware's own extend example uses 0.65). */
const EXTEND_STRENGTH = () => Number(process.env.RUNWARE_EXTEND_STRENGTH) || 0.65;

type RunwareItem = { taskUUID?: string; audioURL?: string; audioUUID?: string; cost?: number; status?: string };
type RunwareError = { taskUUID?: string; message?: string; code?: string };

async function runware(tasks: Record<string, unknown>[]): Promise<{ data: RunwareItem[]; errors: RunwareError[] }> {
  const res = await fetch(RUNWARE_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RUNWARE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(tasks),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as { data?: RunwareItem[]; errors?: RunwareError[] };
  const errors = body.errors ?? (res.ok ? [] : [{ message: `HTTP ${res.status}` }]);
  return { data: body.data ?? [], errors };
}

/** Preview only: the singer comes in at once, so the buyer hears the name in the first seconds (the model likes long intros). */
const NO_INTRO = "song starts directly with the vocal chorus, vocals enter on the first beat, no intro";
const NO_INTRO_NEG = "long instrumental intro, instrumental opening, delayed vocals, wordless humming or la la la at the start";

/** The full music prompt. gen.voice marks songs with a complete prompt from sound.ts. */
export const musicPrompt = (gen: GenState, preview = false) => {
  const style = gen.voice ? [gen.style!, !preview && gen.arc].filter(Boolean).join(" ") : `${gen.style || "Warm Croatian pop"}, ${OLD_VOCAL_STYLE}`;
  return {
    positivePrompt: preview ? `${NO_INTRO}. ${style} The singer starts singing words on the very first beat.` : style,
    negativePrompt: [gen.voice ? "" : OLD_NEGATIVE, gen.negative, preview && NO_INTRO_NEG].filter(Boolean).join(", "),
  };
};

const base = (uuid: string, webhookURL: string, gen: GenState, preview = false) => ({
  taskType: "audioInference",
  taskUUID: uuid,
  model: MODEL(),
  ...musicPrompt(gen, preview),
  seed: gen.seed,
  outputType: "URL",
  outputFormat: "MP3",
  ttl: 86_400,
  includeCost: true,
  numberResults: 1,
  deliveryMethod: "async",
  webhookURL,
});

const settings = (gen: GenState, lyrics: string) => ({
  lyrics: lyrics.slice(0, 3000),
  ...(gen.bpm && { bpm: gen.bpm }),
  ...(gen.key && { keyScale: gen.key }),
  ...(gen.meter && { timeSignature: gen.meter }),
  vocalLanguage: "hr",
});

/** Preview length: chorus + first verse; slow songs need a few seconds more to finish the verse. */
export const previewSeconds = (gen: GenState) => siteConfig.preview.seconds + ((gen.bpm ?? 100) < 85 ? 7 : 0);

/**
 * What is sung in the preview. A fast, short text doesn't fill the 45 s, and the model then pads the start with
 * "la la la" before the name. So when there is time left after the verse, the first lines of the chorus come back.
 */
export function previewLyrics(gen: GenState) {
  const text = gen.preview_lyrics ?? "";
  const lineS = Math.min(5, (8 * 60) / (gen.bpm ?? 100)); // about two bars a line, 5 s in slow songs (measured)
  const spare = Math.round(((gen.preview_seconds ?? previewSeconds(gen)) - lyricLines(text).length * lineS) / lineS);
  const hook = lyricLines(section(text, "chorus")).slice(0, Math.min(4, spare));
  return spare >= 2 && hook.length ? `${text}\n\n[chorus]\n${hook.join("\n")}` : text;
}

/**
 * Puts the directions into the section tags for the music model: "[chorus]" → "[Chorus - anthemic]" (see DIRECTIONS in sound.ts).
 */
export function directed(gen: GenState, text: string, whole = false) {
  const d = gen.directions;
  if (!d) return text;
  const NAMES: Record<string, string> = { chorus: "Chorus", verse: "Verse", "pre-chorus": "Pre-Chorus", bridge: "Bridge", outro: "Outro" };
  const last = whole ? text.toLowerCase().lastIndexOf("[chorus]") : -1;
  let verses = 0;
  return text.replace(/^[ \t]*\[([a-z-]+)[^\]\n]*\]/gim, (tag, kind: string, at: number) => {
    const k = kind.toLowerCase();
    if (k === "verse") verses++;
    const how = k === "chorus" ? (last >= 0 && at >= last ? d.final || d.chorus : d.chorus) : k === "verse" ? (verses > 1 ? d.verse2 || d.verse : d.verse) : k === "pre-chorus" ? d.prechorus : k === "bridge" ? d.bridge : k === "outro" ? d.outro : "";
    return how && NAMES[k] ? `[${NAMES[k]} - ${how}]` : tag;
  });
}

/** Starts the preview (chorus + first verse, no intro). Returns the task id, or throws with Runware's message. */
export async function submitPreview(gen: GenState, webhookURL: string, uuid: string = crypto.randomUUID()) {
  const { errors } = await runware([
    { ...base(uuid, webhookURL, gen, true), duration: gen.preview_seconds ?? previewSeconds(gen), settings: settings(gen, directed(gen, previewLyrics(gen))) },
  ]);
  if (errors.length) throw new Error(errors.map((e) => e.message || e.code).join("; ") || "runware error");
  return uuid;
}

/** Full-song length for a package. */
export const fullSeconds = (row: OrderRow) => {
  const id = packageOfRow(row)?.id ?? "";
  return siteConfig.preview.fullSeconds[id] ?? siteConfig.preview.fullSeconds.default;
};

/**
 * Extends the stored preview into the full song: the first seconds are kept as they are, the rest is written
 * from where the preview ends, with the whole lyrics as context.
 */
export async function submitFull(row: OrderRow, gen: GenState, webhookURL: string, uuid: string = crypto.randomUUID()) {
  const mini = packageOfRow(row)?.id === "mini";
  // A short instrumental bar at the join, so the first new line is not sung over the seam (it got swallowed there).
  const lyrics = `${gen.voice ? previewLyrics(gen) : gen.preview_lyrics}\n\n[instrumental]\n\n${mini ? gen.mini_rest_lyrics || gen.rest_lyrics : gen.rest_lyrics}`;
  // Previews made before 23 Dec 2026 were 30 s with no stored length.
  const keep = Math.max(10, (gen.preview_seconds ?? 30) - 2);
  const { errors } = await runware([
    {
      ...base(uuid, webhookURL, gen),
      strength: EXTEND_STRENGTH(),
      inputs: { audio: row.preview_url },
      settings: { ...settings(gen, directed(gen, lyrics, true)), repaintingStart: keep, repaintingEnd: fullSeconds(row) },
    },
  ]);
  if (errors.length) throw new Error(errors.map((e) => e.message || e.code).join("; ") || "runware error");
  return uuid;
}

/** Asks Runware how a task is doing. */
export async function taskResult(uuid: string): Promise<{ state: "running" } | { state: "done"; url: string; cost?: number } | { state: "failed"; error: string }> {
  const { data, errors } = await runware([{ taskType: "getResponse", taskUUID: uuid }]);
  const err = errors.find((e) => !e.taskUUID || e.taskUUID === uuid);
  // Runware itself is briefly unreachable: that says nothing about the song, ask again later.
  if (err?.message?.startsWith("HTTP 5")) return { state: "running" };
  if (err) return { state: "failed", error: err.message || err.code || "runware error" };
  const item = data.find((d) => d.taskUUID === uuid && d.audioURL);
  return item?.audioURL ? { state: "done", url: item.audioURL, cost: item.cost } : { state: "running" };
}

/** A random seed, kept with the order so the continuation uses the same one. */
export const newSeed = () => Math.floor(Math.random() * 2_000_000_000);
