import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { siteConfig } from "@/config/site";
import { cleanStory, packageOfRow } from "@/config/packages";
import { formatDateHr, orDefault } from "./order";
import { countOrders, dbEnabled, type GenState, type OrderRow } from "./db";

/**
 * Automatic songs. Claude writes the lyrics (opening on the chorus with the name), Runware's ACE-Step 1.5 XL
 * makes a short preview from intro + chorus, and after payment the same preview is extended into the full song,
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
    style: {
      type: "string",
      description:
        "Music prompt in English for ACE-Step (max 400 characters): genre, instruments, lead vocal gender, mood, 'clear Croatian diction'.",
    },
    bpm: { type: "integer", description: "Tempo, 70 to 150." },
    key: { type: "string", description: "Key like 'D minor' or 'G major'." },
    preview_lyrics: {
      type: "string",
      description: "'[intro]' then '[chorus]' with 6 to 8 short lines; the name is sung in the first chorus line.",
    },
    rest_lyrics: {
      type: "string",
      description: "Rest of the song after the first chorus: [verse], [chorus], [verse] or [bridge], [chorus], [outro].",
    },
    mini_rest_lyrics: { type: "string", description: "Short ending for a 60 s version: one [verse] of 4 lines and an [outro] line." },
  },
  required: ["title", "style", "bpm", "key", "preview_lyrics", "rest_lyrics", "mini_rest_lyrics"],
  additionalProperties: false,
} as const;

const SYSTEM = `Pišeš tekstove personaliziranih pjesama na hrvatskom za "moja pjesma" (pjesme za rođendane, obljetnice, vjenčanja, pozivnice). Pjesmu zatim pjeva AI glazbeni model (ACE-Step), pa tekst mora biti lako pjevljiv.

Pravila:
- Pjesma POČINJE refrenom: kratki [intro] (bez teksta), zatim [chorus] u kojem se ime pjeva već u prvom stihu. Taj početak je besplatni pregled od ${siteConfig.preview.seconds} sekundi, pa mora odmah zvučati osobno i zarazno.
- Koristi stvarne sitnice iz priče kupca (nadimke, fore, navike, mjesta, imena). Ništa ne izmišljaj o osobi što bi moglo biti netočno; općenite slike su u redu.
- Prirodan hrvatski, kao da su pisali ljudi: kratki stihovi (6 do 10 slogova), jasne rime ili asonance, bez kitnjastih fraza i bez engleskih riječi osim ako ih kupac koristi. Ne koristi crtice (– ili —) ni emoji.
- Ime piši točno kako ga je kupac napisao. Ako je dijalekt jasan iz priče (npr. Dalmacija, ikavica), smiješ ga lagano koristiti.
- Ako je to video pozivnica, refren poziva goste na proslavu i spominje slavljenika; datum, sat i mjesto iz priče pjevaj u strofama.
- Ton prati prigodu: veselo za rođendan, nježno za obljetnicu, toplo i dirljivo za roditelje i bake, smiješno ako kupac piše fore.
- Oznake sekcija na engleskom u uglatim zagradama: [intro], [verse], [chorus], [bridge], [outro]. Bez ikakvih drugih napomena u tekstu.
- Cijeli tekst (preview_lyrics + rest_lyrics) najviše 1600 znakova, za pjesmu od oko 2:30.
- style piši na engleskom, za glazbeni model: žanr, instrumenti, spol glavnog vokala, raspoloženje, i uvijek "clear Croatian diction". Bez imena stvarnih izvođača.`;

function brief(row: OrderRow) {
  const pkg = packageOfRow(row);
  return [
    `Prigoda: ${orDefault(row.occasion ?? "")}`,
    `Ime u pjesmi: ${row.recipient_name}`,
    `Stil glazbe koji je kupac odabrao: ${orDefault(row.music_style ?? "")}`,
    row.event_date ? `Datum proslave: ${formatDateHr(row.event_date)}` : "",
    pkg?.id === "pozivnica" ? "Vrsta: video pozivnica" : "",
    `\nPriča kupca (pitanja i odgovori):\n${cleanStory(row.story)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

let anthropic: Anthropic | null = null;

/** One Claude call: title, music prompt and lyrics split into preview / rest. */
export async function writeLyrics(row: OrderRow) {
  anthropic ??= new Anthropic();
  const res = await anthropic.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: LYRICS_SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content: brief(row) }],
  });
  if (res.stop_reason === "refusal") throw new Error("lyrics refused");
  if (res.stop_reason === "max_tokens") throw new Error("lyrics cut off");
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const out = JSON.parse(text) as {
    title: string;
    style: string;
    bpm: number;
    key: string;
    preview_lyrics: string;
    rest_lyrics: string;
    mini_rest_lyrics: string;
  };
  if (!out.preview_lyrics?.trim() || !out.rest_lyrics?.trim()) throw new Error("empty lyrics");
  return {
    title: out.title.trim().slice(0, 120),
    style: out.style.trim().slice(0, 600),
    bpm: Math.min(150, Math.max(70, Math.round(out.bpm) || 110)),
    key: /^[A-G][#b]? (major|minor)$/i.test(out.key.trim()) ? out.key.trim() : "",
    preview_lyrics: out.preview_lyrics.trim(),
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

const base = (uuid: string, webhookURL: string, gen: GenState) => ({
  taskType: "audioInference",
  taskUUID: uuid,
  model: MODEL(),
  positivePrompt: gen.style || "Upbeat Croatian pop, clear Croatian diction",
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
  vocalLanguage: "hr",
});

/** Starts the preview (intro + chorus). Returns the task id, or throws with Runware's message. */
export async function submitPreview(gen: GenState, webhookURL: string) {
  const uuid = crypto.randomUUID();
  const { errors } = await runware([
    { ...base(uuid, webhookURL, gen), duration: siteConfig.preview.seconds, settings: settings(gen, gen.preview_lyrics ?? "") },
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
export async function submitFull(row: OrderRow, gen: GenState, webhookURL: string) {
  const uuid = crypto.randomUUID();
  const mini = packageOfRow(row)?.id === "mini";
  const lyrics = `${gen.preview_lyrics}\n\n${mini ? gen.mini_rest_lyrics || gen.rest_lyrics : gen.rest_lyrics}`;
  const keep = Math.max(10, siteConfig.preview.seconds - 2);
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
  if (err) return { state: "failed", error: err.message || err.code || "runware error" };
  const item = data.find((d) => d.taskUUID === uuid && d.audioURL);
  return item?.audioURL ? { state: "done", url: item.audioURL, cost: item.cost } : { state: "running" };
}

/** A random seed, kept with the order so the continuation uses the same one. */
export const newSeed = () => Math.floor(Math.random() * 2_000_000_000);
