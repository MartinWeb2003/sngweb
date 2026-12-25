import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { siteConfig } from "@/config/site";
import { cleanStory, packageOfRow } from "@/config/packages";
import { formatDateHr, orDefault } from "./order";
import { otherSound, shortlist, soundOf, type Shortlist } from "./sound";
import { countOrders, dbEnabled, type GenState, type OrderRow } from "./db";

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

const LYRICS_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Kratak naslov pjesme na hrvatskom." },
    name_accusative: {
      type: "string",
      description:
        "The recipient's name exactly as the buyer wrote it, only in the Croatian accusative, as it stands after 'Pjesma za': Ljerka → Ljerku, Marko → Marka, baka Mara → baku Maru, Ana i Ivan → Anu i Ivana, Ines → Ines. Nothing else added.",
    },
    production: { type: "string", description: "The id of the production you chose from the list in the message." },
    voice: { type: "string", description: "The id of the singer you chose from the list in the message." },
    arrangement: {
      type: "string",
      description:
        "One or two sentences in English for the music model (max 300 characters): how THIS song should move and feel, from the story (how the chorus and verse differ, where it lifts, one unusual musical detail). The singer is there from the first beat, so never describe an opening, an intro or instruments before the voice. Everything is sung: no spoken or half-spoken lines, no sound effects or laughter. Don't repeat the production or the singer. Never use the words warm, tender, heartfelt, gentle or joyful.",
    },
    custom_sound: {
      type: "string",
      description:
        "Only when the message says the buyer typed their OWN style, otherwise an empty string: 2 sentences in English describing exactly that style for the music model (genre, instruments, groove, mix). If they named an artist or song, describe the sound in general terms and never write the name.",
    },
    custom_bpm: { type: "integer", description: "Typical tempo of the buyer's own style, 0 when there is none." },
    preview_lyrics: {
      type: "string",
      description:
        "Starts DIRECTLY with '[chorus]' (no intro): 4 to 6 short lines (6 to 9 syllables each), the name sung in the very first line. Then '[verse]' with 4 lines full of the buyer's own details.",
    },
    rest_lyrics: {
      type: "string",
      description: "Rest of the song after the first chorus and first verse: [chorus], [verse] or [bridge], [chorus], [outro].",
    },
    mini_rest_lyrics: { type: "string", description: "Short ending for a 75 s version, after the first chorus and verse: the [chorus] again and an [outro] line." },
  },
  required: ["title", "name_accusative", "production", "voice", "arrangement", "custom_sound", "custom_bpm", "preview_lyrics", "rest_lyrics", "mini_rest_lyrics"],
  additionalProperties: false,
} as const;

const SYSTEM = `Pišeš tekstove personaliziranih pjesama na hrvatskom za "moja pjesma" (pjesme za rođendane, obljetnice, vjenčanja, pozivnice). Pjesmu zatim pjeva AI glazbeni model (ACE-Step), pa tekst mora biti lako pjevljiv.

Pravila:
- Pjesma POČINJE ODMAH refrenom, BEZ uvoda: prvo [chorus] u kojem se ime pjeva već u prvom stihu, zatim prva [verse] s najosobnijim sitnicama iz priče (nadimak, fora, mjesto, navika). Taj početak (preview_lyrics) je besplatni pregled od oko ${siteConfig.preview.seconds} sekundi: kupac u njemu mora čuti ime u prvoj sekundi i prepoznati svoju priču u strofi.
- Koristi stvarne sitnice iz priče kupca (nadimke, fore, navike, mjesta, imena). Ništa ne izmišljaj o osobi što bi moglo biti netočno; općenite slike su u redu.
- Prirodan hrvatski, kao da su pisali ljudi: jasne rime ili asonance, bez kitnjastih fraza i bez engleskih riječi osim ako ih kupac koristi. Ne koristi crtice (– ili —) ni emoji.
- PJEVLJIVOST JE NAJVAŽNIJA, jer model inače žuri i guta riječi:
  - Svaki stih ima 6 do 9 slogova, nikad više od 10. Stihovi koji se rimuju imaju isti broj slogova.
  - Refren ima 4 do 6 stihova (najviše 44 sloga ukupno), strofe 4 stiha. Manje riječi, više prostora za dah.
  - Jedan stih je jedna misao koja se otpjeva u jednom dahu. Kraj stiha je prirodna pauza.
  - Izbjegavaj gomilanje suglasnika i duge složenice; brojeve piši slovima.
  - IME MORA BITI JASNO ČUJNO: stavi ga na POČETAK stiha, odvojeno zarezom ("Ana, sretan ti rođendan"), nikad odmah iza riječi koja završava istim ili sličnim glasom ("rođendan Ana" se stopi u jednu riječ).
- Ime piši točno kako ga je kupac napisao. Ako je dijalekt jasan iz priče (npr. Dalmacija, ikavica), smiješ ga lagano koristiti.
- Ako je to video pozivnica, refren poziva goste na proslavu i spominje slavljenika; datum, sat i mjesto iz priče pjevaj u strofama.
- Ton prati prigodu: veselo za rođendan, nježno za obljetnicu, toplo i dirljivo za roditelje i bake, smiješno ako kupac piše fore.
- Oznake sekcija na engleskom u uglatim zagradama: [verse], [chorus], [bridge], [outro]. Nikad [intro] na početku. Bez ikakvih drugih napomena u tekstu.
- Cijeli tekst (preview_lyrics + rest_lyrics) najviše 1200 znakova, za pjesmu od oko 2:30.
- Dobit ćeš kratki popis produkcija i pjevača. Poredani su nasumično, zato da pjesme ne zvuče isto: uzmi PRVU produkciju i PRVOG pjevača, osim ako se zaista kose s pričom, prigodom ili željom kupca (npr. klupska glazba za tužnu priču). Tada uzmi sljedećeg na popisu. Ne biraj nešto dalje samo zato što paše malo bolje. Tekst napiši za taj zvuk: poskočna pjesma ima kratke, udarne stihove, balada duge samoglasnike.
- SVAKA PJESMA MORA BITI DRUGAČIJA. Drži se zadanog oblika refrena i pristupa strofi iz poruke. Nađi JEDNU misao ili rečenicu iz priče koja može biti samo o toj osobi i na njoj sagradi refren. Općeniti refren koji bi vrijedio za bilo koga nije dobar.
- Izbjegavaj istrošene fraze i rime: "sretan dan", "ovo je tvoj dan", "srce pjeva", "cijeli svijet", "sunce sja", "uz tebe sve je lakše", "hvala za svaki dan", dan/znam/sam, tebe/mene. "Sretan rođendan" smije doći najviše jednom u refrenu.
- arrangement piši na engleskom, bez imena stvarnih izvođača.`;

/** Croatian syllables ≈ vowels, plus syllabic r (prst, vrt, trčati). */
export function syllables(line: string) {
  const w = line.toLowerCase().replace(/[^a-zčćšžđ ]/g, " ");
  const vowels = (w.match(/[aeiou]/g) ?? []).length;
  const syllabicR = (w.match(/(^|[^aeiou])r(?=[^aeiou ]|$)/g) ?? []).length;
  return vowels + syllabicR;
}

const lyricLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("["));

/** The text of the first [tag] section (up to the next section tag). */
export function section(text: string, tag: string) {
  const m = text.match(new RegExp(`\\[${tag}[^\\]]*\\]([\\s\\S]*?)(?=\\n\\s*\\[|$)`, "i"));
  return m ? m[1] : "";
}

/** Drops an intro (or anything) before the first sung section, so the preview opens on the name. */
export const noIntro = (preview: string) => preview.replace(/^[\s\S]*?(?=\[(chorus|verse))/i, "").trim();

/** What makes lyrics too dense to sing cleanly, as feedback for one rewrite (empty when fine). */
export function densityProblems(preview: string, rest: string) {
  const out: string[] = [];
  const chorus = lyricLines(section(preview, "chorus"));
  const verse = lyricLines(section(preview, "verse"));
  if (!verse.length) out.push("preview_lyrics mora nakon refrena imati [verse] od 4 stiha s detaljima iz priče.");
  if (verse.length > 4) out.push(`Strofa u preview_lyrics ima ${verse.length} stihova, smije najviše 4.`);
  const total = chorus.reduce((a, l) => a + syllables(l), 0);
  if (chorus.length > 6) out.push(`Refren u preview_lyrics ima ${chorus.length} stihova, smije najviše 6.`);
  if (total > 48) out.push(`Refren ima ${total} slogova, smije najviše 44.`);
  const long = [...lyricLines(preview), ...lyricLines(rest)].filter((l) => syllables(l) > 10);
  if (long.length) out.push(`Ovi stihovi imaju više od 10 slogova, skrati ih: ${long.slice(0, 6).map((l) => `"${l}"`).join(", ")}.`);
  return out;
}

/** Orders whose lyrics were written before the sound catalogue (sound.ts): their prompt still needs these. */
const OLD_VOCAL_STYLE =
  "natural human vocal phrasing, relaxed unhurried delivery, breaths and short pauses between lines, every word sung clearly, expressive dynamics, warm emotional performance, clear Croatian diction";
const OLD_NEGATIVE =
  "rushed vocals, skipped words, mumbled lyrics, slurred words, robotic voice, heavy autotune, monotone flat delivery, spoken word, rap, distorted vocals";

function brief(row: OrderRow, list: Shortlist) {
  const pkg = packageOfRow(row);
  return [
    `Prigoda: ${orDefault(row.occasion ?? "")}`,
    `Ime u pjesmi: ${row.recipient_name}`,
    `Stil glazbe koji je kupac odabrao: ${orDefault(row.music_style ?? "")}`,
    row.event_date ? `Datum proslave: ${formatDateHr(row.event_date)}` : "",
    pkg?.id === "pozivnica" ? "Vrsta: video pozivnica" : "",
    `\nPriča kupca (pitanja i odgovori):\n${cleanStory(row.story)}`,
    list.custom ? `\nKupac je sam upisao stil glazbe: "${list.custom}". Opiši točno taj stil u custom_sound i custom_bpm, a produkciju s popisa odaberi samo kao najbližu po tempu.` : "",
    `\nProdukcije (odaberi jednu, vrati njezin id):\n${list.productions.map((p) => `- ${p.id}: paše za: ${p.fits}. Zvuk: ${p.sound}`).join("\n")}`,
    `\nPjevači (odaberi jednog, vrati njegov id):\n${list.voices.map((v) => `- ${v.id}: ${v.sound}`).join("\n")}`,
    `\nOblik za ovu pjesmu:\n- ${list.shape}\n- ${list.angle}`,
  ]
    .filter(Boolean)
    .join("\n");
}

let anthropic: Anthropic | null = null;

/** One Claude call: title, the picked sound and lyrics split into preview / rest. The seed decides the shortlist. */
export async function writeLyrics(row: OrderRow, seed: number) {
  anthropic ??= new Anthropic();
  const list = shortlist(seed, { style: row.music_style, occasion: row.occasion, story: row.story });
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: brief(row, list) }];
  let out = await ask(messages);
  // Too dense to sing cleanly: one rewrite with the exact problems (rare, costs one more call).
  const problems = densityProblems(out.parsed.preview_lyrics ?? "", out.parsed.rest_lyrics ?? "");
  if (problems.length) {
    messages.push({ role: "assistant", content: out.raw }, { role: "user", content: `Tekst je pregust za pjevanje. Ispravi:\n- ${problems.join("\n- ")}\nVrati cijeli JSON ponovno.` });
    out = await ask(messages).catch(() => out);
  }
  const sound = soundOf(seed, list, out.parsed);
  return { lyrics: { ...clean(out.parsed), name_acc: accusative(row.recipient_name, out.parsed.name_accusative), ...sound }, alt: otherSound(list, sound, out.parsed) };
}

async function ask(messages: Anthropic.Beta.BetaMessageParam[]) {
  const res = await anthropic!.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: LYRICS_SCHEMA } },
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
  production: string;
  voice: string;
  arrangement: string;
  custom_sound?: string;
  custom_bpm?: number;
  preview_lyrics: string;
  rest_lyrics: string;
  mini_rest_lyrics: string;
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
  const style = gen.voice ? gen.style! : `${gen.style || "Warm Croatian pop"}, ${OLD_VOCAL_STYLE}`;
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

/** Starts the preview (chorus + first verse, no intro). Returns the task id, or throws with Runware's message. */
export async function submitPreview(gen: GenState, webhookURL: string, uuid: string = crypto.randomUUID()) {
  const { errors } = await runware([
    { ...base(uuid, webhookURL, gen, true), duration: gen.preview_seconds ?? previewSeconds(gen), settings: settings(gen, previewLyrics(gen)) },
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
      settings: { ...settings(gen, lyrics), repaintingStart: keep, repaintingEnd: fullSeconds(row) },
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
