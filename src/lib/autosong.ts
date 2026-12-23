import "server-only";
import { siteConfig } from "@/config/site";
import { hasLyricsPdf } from "@/config/packages";
import { getOrder, keepFile, patchOrder, type GenState, type GenTask, type OrderRow } from "./db";
import { genFailedOwnerEmail, songOwnerEmail, songReadyEmail } from "./email";
import { cancelMails, ownerAddress, sendMail } from "./mail";
import { sendPreviewMails } from "./preview-mail";
import { lyricsPdfUrl, signPay } from "./sign";
import { genEnabled, newSeed, previewSeconds, submitFull, submitPreview, taskResult, writeLyrics } from "./songgen";

/**
 * The automatic song as a small state machine on orders.gen:
 *   tekst  → Claude is writing the lyrics
 *   glazba → the preview is being generated at Runware
 *   gotovo → preview stored, e-mailed, /pregled plays it
 *   rucno  → something failed; the owner makes the preview by hand (the old flow)
 * After payment gen.full tracks the continuation into the full song.
 *
 * advance() moves an order forward by asking Runware. It is called by the /pregled page while it polls, by Runware's
 * webhook and by the thank-you page, so nothing depends on one of them arriving. Conditional updates make sure
 * each e-mail goes out once.
 */

const now = () => new Date().toISOString();
const ageS = (iso?: string) => (iso ? (Date.now() - new Date(iso).getTime()) / 1000 : Infinity);

/** Lyrics should take under a minute; music ~15 to 60 s plus queue. Past these, give up and hand over. */
const LYRICS_TIMEOUT_S = 150;
const MUSIC_TIMEOUT_S = 6 * 60;
/**
 * Runware now and then fails a job or never finishes it, and the same job works on the next try. Songs normally take
 * 10 to 40 s, so after this long (or on an error) it is sent again, at most MAX_RETRIES times.
 */
const STUCK_S = 75;
const MAX_RETRIES = 2;
/** A task sent this recently may not be known to Runware yet, so its errors don't count. */
const FRESH_S = 8;

const webhookUrl = (id: string) => `${siteConfig.siteUrl}/api/pjesma/runware?id=${encodeURIComponent(id)}&t=${signPay(id)}`;

async function saveGen(row: OrderRow, gen: GenState, extra: Record<string, unknown> = {}, where = "") {
  return patchOrder(row.id, { gen, ...extra }, where);
}

/** Hands the preview over to the owner (manual flow) and tells them why. */
async function toManual(row: OrderRow, reason: string) {
  console.error(`[gen] ${row.id} preview → manual: ${reason}`);
  const gen: GenState = { ...(row.gen ?? { at: now() }), stage: "rucno", at: now(), error: reason.slice(0, 300) };
  // Only the request that flips the stage sends the e-mail.
  const updated = await saveGen(row, gen, {}, "gen->>stage=neq.rucno");
  if (updated) await sendMail({ to: ownerAddress(), replyTo: row.customer_email, ...genFailedOwnerEmail(updated, "pregled", reason) });
}

/** How a song's task is doing. An earlier task that finishes late counts too. */
async function songResult(task: GenTask) {
  const r = await taskResult(task.uuid);
  if (r.state === "done") return r;
  for (const uuid of task.old ?? []) {
    const late = await taskResult(uuid);
    if (late.state === "done") return late;
  }
  return r.state === "failed" && ageS(task.at) < FRESH_S ? ({ state: "running" } as const) : r;
}

/**
 * Sends a failed or stuck song to Runware again. The page, the webhook and follow() may all notice at the same moment:
 * the update only succeeds for the first one, which then does the sending. False when the tries are used up.
 */
async function retry(row: OrderRow, kind: "preview" | "full", reason: string): Promise<boolean> {
  const gen = row.gen!;
  const task = gen[kind]!;
  const old = task.old ?? [];
  if (old.length >= MAX_RETRIES) return false;
  const next: GenTask = { uuid: crypto.randomUUID(), at: now(), status: "running", old: [...old, task.uuid] };
  const where = `gen->${kind}->>uuid=eq.${task.uuid}&${kind === "preview" ? "preview_url" : "song_url"}=is.null`;
  const won = await saveGen(row, { ...gen, [kind]: next }, {}, where);
  if (!won) return true; // someone else is already on it
  console.warn(`[gen] ${row.id} ${kind} retry ${next.old!.length}: ${reason}`);
  const hook = webhookUrl(row.id);
  // If this fails too, the next check sees it and uses the next try.
  await (kind === "preview" ? submitPreview(gen, hook, next.uuid) : submitFull(row, gen, hook, next.uuid)).catch((e) =>
    console.error(`[gen] ${row.id} ${kind} retry not accepted:`, e instanceof Error ? e.message : e),
  );
  return true;
}

/** Starting a song: a second go after a moment when Runware doesn't accept it. */
const twice = (start: () => Promise<string>) => start().catch(() => sleep(3000).then(start));

/** Right after a preview order is saved: write the lyrics, then start the preview at Runware. */
export async function startPreview(orderId: string) {
  let row = await getOrder(orderId);
  if (!row) return;
  const seed = newSeed();
  row = (await saveGen(row, { stage: "tekst", at: now(), seed })) ?? row;
  try {
    const lyrics = await writeLyrics(row, seed);
    const gen: GenState = { ...lyrics, seed, stage: "glazba", at: now() };
    gen.preview_seconds = previewSeconds(gen);
    const id = row.id;
    const uuid = await twice(() => submitPreview(gen, webhookUrl(id)));
    await saveGen(row, { ...gen, preview: { uuid, at: now(), status: "running" } });
  } catch (e) {
    await toManual(row, e instanceof Error ? e.message : String(e));
    return;
  }
  // Finish it here too, so the preview is stored and e-mailed even if the buyer closes the page
  // and Runware's webhook never arrives (that is how PJ-4852 got stuck).
  await follow(orderId, async (r) => (await advancePreview(r)).stage === "glazba");
}

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

/** Keeps advancing an order every few seconds while `step` says it is still running, within the function's time. */
async function follow(orderId: string, step: (row: OrderRow) => Promise<boolean>, budgetS = 240) {
  const until = Date.now() + budgetS * 1000;
  while (Date.now() < until) {
    await sleep(4000);
    const row = await getOrder(orderId);
    if (!row || !(await step(row).catch(() => true))) return;
  }
}

/** Same for the full song after payment (called from fulfilPaid via after()). */
export const followFull = (orderId: string) => follow(orderId, async (r) => (await advanceFull(r)).stage === "running");

/** What the waiting page shows. */
export type PreviewState =
  | { stage: "tekst"; seconds: number }
  /** While the music is made, the waiting page already shows the title and chorus to read along. */
  | { stage: "glazba"; seconds: number; title?: string; lyrics?: string }
  | { stage: "gotovo"; url: string }
  | { stage: "rucno" }
  | { stage: "none" };

/** Moves the preview forward (stores it and e-mails it when Runware is done) and reports where it stands. */
export async function advancePreview(row: OrderRow): Promise<PreviewState> {
  if (row.preview_url) return { stage: "gotovo", url: row.preview_url };
  const gen = row.gen;
  if (!gen) return { stage: "none" };
  if (gen.stage === "rucno") return { stage: "rucno" };

  if (gen.stage === "tekst") {
    if (ageS(gen.at) > LYRICS_TIMEOUT_S) {
      await toManual(row, "pisanje teksta je predugo trajalo");
      return { stage: "rucno" };
    }
    return { stage: "tekst", seconds: Math.round(ageS(gen.at)) };
  }

  const words = { title: gen.title, lyrics: gen.preview_lyrics?.replace(/^\s*\[[^\]]*\]\s*$/gm, "").trim() };
  const task = gen.preview;
  if (!task) return { stage: "glazba", seconds: 0, ...words };
  const r = await songResult(task);
  const making: PreviewState = { stage: "glazba", seconds: Math.round(ageS(task.at)), ...words };
  if (r.state === "running") {
    if (ageS(task.at) > STUCK_S && (await retry(row, "preview", "zapelo"))) return making;
    if (ageS(task.at) > MUSIC_TIMEOUT_S) {
      await toManual(row, "glazba nije stigla na vrijeme");
      return { stage: "rucno" };
    }
    return making;
  }
  if (r.state === "failed") {
    if (await retry(row, "preview", r.error)) return making;
    await toManual(row, `Runware: ${r.error}`);
    return { stage: "rucno" };
  }

  // Done: keep the file ourselves (Runware links expire), then e-mail it, once.
  const url = (await keepFile(r.url, "pregledi", `${row.id}-${crypto.randomUUID().slice(0, 12)}.mp3`)) ?? r.url;
  const done: GenState = { ...gen, stage: "gotovo", preview: { ...task, status: "done" } };
  const won = await saveGen(row, done, { preview_url: url, preview_sent_at: now() }, "preview_url=is.null");
  if (!won) {
    const fresh = await getOrder(row.id);
    return fresh?.preview_url ? { stage: "gotovo", url: fresh.preview_url } : { stage: "glazba", seconds: 0 };
  }
  const { ids } = await sendPreviewMails(won, url);
  if (ids.length && !(await patchOrder(won.id, { reminder_ids: ids }))) await cancelMails(ids);
  return { stage: "gotovo", url };
}

/** Whether a paid order gets its full song automatically (auto preview done and stored). */
export const autoFullPossible = (row: OrderRow) =>
  genEnabled() && row.flow === "preview" && row.gen?.stage === "gotovo" && !!row.preview_url && !!row.gen.rest_lyrics;

/** After payment: extend the preview into the full song. Returns false when it couldn't start (owner is told). */
export async function startFull(row: OrderRow): Promise<boolean> {
  const gen = row.gen!;
  try {
    const uuid = await twice(() => submitFull(row, gen, webhookUrl(row.id)));
    await saveGen(row, { ...gen, full: { uuid, at: now(), status: "running" } });
    return true;
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    console.error(`[gen] ${row.id} full song failed to start: ${reason}`);
    await saveGen(row, { ...gen, full: { uuid: "", at: now(), status: "failed", error: reason } });
    await sendMail({ to: ownerAddress(), replyTo: row.customer_email, ...genFailedOwnerEmail(row, "pjesma", reason) });
    return false;
  }
}

export type SongState = { stage: "none" | "running" | "failed" } | { stage: "gotovo"; url: string };

/** Moves the full song forward: when Runware is done, store it and e-mail it to the buyer (once). */
export async function advanceFull(row: OrderRow): Promise<SongState> {
  if (row.song_url) return { stage: "gotovo", url: row.song_url };
  const gen = row.gen;
  const task = gen?.full;
  if (!gen || !task) return { stage: "none" };
  if (task.status === "failed") return { stage: "failed" };

  const fail = async (reason: string) => {
    const updated = await saveGen(row, { ...gen, full: { ...task, status: "failed", error: reason } }, {}, "song_url=is.null&gen->full->>status=neq.failed");
    if (updated) await sendMail({ to: ownerAddress(), replyTo: row.customer_email, ...genFailedOwnerEmail(updated, "pjesma", reason) });
    return { stage: "failed" } as const;
  };

  const r = await songResult(task);
  const stuck = r.state === "running" && ageS(task.at) > STUCK_S;
  if ((stuck || r.state === "failed") && (await retry(row, "full", r.state === "failed" ? r.error : "zapelo"))) return { stage: "running" };
  if (r.state === "running") return ageS(task.at) > MUSIC_TIMEOUT_S ? fail("pjesma nije stigla na vrijeme") : { stage: "running" };
  if (r.state === "failed") return fail(`Runware: ${r.error}`);

  const url = await keepFile(r.url, "pjesme", `${row.id}-${crypto.randomUUID()}.mp3`);
  if (!url) return fail("spremanje pjesme nije uspjelo (pokreni supabase/008_preview.sql)");
  const won = await saveGen(row, { ...gen, full: { ...task, status: "done" } }, { song_url: url, song_sent_at: now() }, "song_url=is.null");
  if (!won) return { stage: "gotovo", url: (await getOrder(row.id))?.song_url ?? url };
  const pdfUrl = hasLyricsPdf(won) ? lyricsPdfUrl(won.id) : undefined;
  await Promise.all([
    sendMail({ to: won.customer_email, replyTo: ownerAddress(), ...songReadyEmail(won, url, gen.title, pdfUrl) }),
    sendMail({ to: ownerAddress(), replyTo: won.customer_email, ...songOwnerEmail(won, url, pdfUrl) }),
  ]);
  return { stage: "gotovo", url };
}
