import "server-only";
import { siteConfig } from "@/config/site";
import { hasLyricsPdf } from "@/config/packages";
import { editGen, getOrder, keepFile, opensQuietly, patchGen, patchOrder, unfinishedOrders, type GenAlt, type GenState, type GenTask, type OrderRow } from "./db";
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
const LYRICS_TIMEOUT_S = 210; // writing takes 45 to 70 s, twice that with a rewrite
const MUSIC_TIMEOUT_S = 6 * 60;
/**
 * Runware now and then fails a job or never finishes it, and the same job works on the next try. Songs normally take
 * 10 to 40 s, so after this long (or on an error) it is sent again, at most MAX_RETRIES times.
 */
const STUCK_S = 75;
const MAX_RETRIES = 2;
/** New takes when the singer comes in too late (about 10 s each); the last one is used whatever it is like. */
const MAX_RETAKES = 2;
/** A task sent this recently may not be known to Runware yet, so its errors don't count. */
const FRESH_S = 8;

const webhookUrl = (id: string) => `${siteConfig.siteUrl}/api/pjesma/runware?id=${encodeURIComponent(id)}&t=${signPay(id)}`;

const saveGen = patchGen;

/** The second version's sound on top of the shared lyrics. */
const withAlt = (gen: GenState, a: GenAlt): GenState => ({
  ...gen,
  style: a.style,
  negative: a.negative,
  bpm: a.bpm,
  key: a.key,
  meter: a.meter,
  production: a.production,
  voice: a.voice,
  arc: a.arc,
  directions: a.directions,
  seed: a.seed,
  preview_seconds: a.preview_seconds,
});

/** The version the buyer took: its preview file and sound, which the full song continues. */
function taken(row: OrderRow): { row: OrderRow; gen: GenState } {
  const gen = row.gen!;
  return gen.pick === "b" && gen.alt?.url ? { row: { ...row, preview_url: gen.alt.url }, gen: withAlt(gen, gen.alt) } : { row, gen };
}

/** Hands the preview over to the owner (manual flow) and tells them why. */
async function toManual(row: OrderRow, reason: string) {
  console.error(`[gen] ${row.id} preview → manual: ${reason}`);
  // Only the request that flips the stage sends the e-mail.
  const updated = await editGen(row.id, (r) =>
    r.preview_url || r.gen?.stage === "rucno" ? null : { gen: { ...r.gen, stage: "rucno", at: now(), error: reason.slice(0, 300) } },
  );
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
  const next: GenTask = { uuid: crypto.randomUUID(), at: now(), status: "running", old: [...old, task.uuid], ...(task.retakes && { retakes: task.retakes }) };
  const where = `gen->${kind}->>uuid=eq.${task.uuid}&${kind === "preview" ? "preview_url" : "song_url"}=is.null`;
  const won = await saveGen(row, { ...gen, [kind]: next }, {}, where);
  if (!won) return true; // someone else is already on it
  console.warn(`[gen] ${row.id} ${kind} retry ${next.old!.length}: ${reason}`);
  const hook = webhookUrl(row.id);
  // If this fails too, the next check sees it and uses the next try.
  await (kind === "preview" ? submitPreview(gen, hook, next.uuid) : submitFull(taken(row).row, taken(row).gen, hook, next.uuid)).catch((e) =>
    console.error(`[gen] ${row.id} ${kind} retry not accepted:`, e instanceof Error ? e.message : e),
  );
  return true;
}

/** A new take with another seed when the preview opens without the singer: the buyer should hear the name at once. */
async function retake(task: GenTask, url: string): Promise<{ seed: number; task: GenTask } | null> {
  const n = task.retakes ?? 0;
  if (n >= MAX_RETAKES || !(await opensQuietly(url))) return null;
  console.warn(`[gen] quiet opening, new take ${n + 1}`);
  return { seed: newSeed(), task: { uuid: crypto.randomUUID(), at: now(), status: "running", retakes: n + 1 } };
}

/** Starting a song: a second go after a moment when Runware doesn't accept it. */
const twice = (start: () => Promise<string>) => start().catch(() => sleep(3000).then(start));

/**
 * Marks a new order as being written. Awaited before the buyer is sent to /pregled: without it the page could open
 * first, find nothing in progress and say the preview takes hours.
 */
export const markWriting = (orderId: string) =>
  editGen(orderId, (r) => (r.gen ? null : { gen: { stage: "tekst", at: now(), seed: newSeed() } }));

/** Right after a preview order is saved: write the lyrics, then start the preview at Runware. */
export async function startPreview(orderId: string) {
  const started = Date.now();
  let row = await getOrder(orderId);
  if (!row) return;
  row = (await markWriting(orderId)) ?? (await getOrder(orderId)) ?? row;
  const seed = row.gen?.seed ?? newSeed();
  try {
    const { lyrics, alt } = await writeLyrics(row, seed);
    const gen: GenState = { ...lyrics, seed, stage: "glazba", at: now() };
    gen.preview_seconds = previewSeconds(gen);
    const id = row.id;
    // Two versions at once: the buyer picks a favourite instead of deciding about the only one.
    const second: GenState = { ...gen, ...alt };
    second.preview_seconds = previewSeconds(second);
    const [uuid, altUuid] = await Promise.all([
      twice(() => submitPreview(gen, webhookUrl(id))),
      submitPreview(second, webhookUrl(id)).catch(() => null), // a bonus: the order goes on without it
    ]);
    const task = (u: string): GenTask => ({ uuid: u, at: now(), status: "running" });
    const saved = await saveGen(row, { ...gen, preview: task(uuid), ...(altUuid && { alt: { ...alt, preview_seconds: second.preview_seconds, task: task(altUuid) } }) });
    if (!saved) throw new Error("spremanje pregleda nije uspjelo");
  } catch (e) {
    await toManual((await getOrder(orderId)) ?? row, e instanceof Error ? e.message : String(e));
    return;
  }
  // Finish it here too, so the preview is stored and e-mailed even if the buyer closes the page
  // and Runware's webhook never arrives (that is how PJ-4852 got stuck).
  await follow(orderId, async (r) => {
    const s = await previewStatus(r);
    return s.stage === "glazba" || s.alt === "running";
  }, 280 - (Date.now() - started) / 1000); // the function itself ends after 300 s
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

/** Both versions moved forward: where the preview stands, and whether the second version is on its way or ready. */
export async function previewStatus(row: OrderRow): Promise<PreviewState & { alt: "none" | "running" | "ready" }> {
  const state = await advancePreview(row);
  const pending = row.gen?.alt && !row.gen.alt.url && row.gen.alt.task.status === "running";
  // Read again: the first version may just have been saved.
  const fresh = pending ? ((await getOrder(row.id)) ?? row) : row;
  return { ...state, alt: await advanceAlt(fresh) };
}

/** Moves the second version forward. One retry, and when it doesn't work out it just isn't offered. */
async function advanceAlt(row: OrderRow): Promise<"none" | "running" | "ready"> {
  const gen = row.gen;
  const a = gen?.alt;
  if (!gen || !a || gen.stage === "rucno") return "none";
  if (a.url) return "ready";
  if (a.task.status === "failed") return "none";
  const r = await songResult(a.task);
  if (r.state === "done") {
    const again = await retake(a.task, r.url);
    if (again) {
      const alt: GenAlt = { ...a, ...again };
      if (await saveGen(row, { ...gen, alt })) await submitPreview(withAlt(gen, alt), webhookUrl(row.id), again.task.uuid).catch(() => {});
      return "running";
    }
    const url = (await keepFile(r.url, "pregledi", `${row.id}-${crypto.randomUUID().slice(0, 12)}.mp3`)) ?? r.url;
    return (await saveGen(row, { ...gen, alt: { ...a, url, task: { ...a.task, status: "done" } } })) ? "ready" : "running";
  }
  if (r.state === "running" && ageS(a.task.at) < STUCK_S) return "running";
  if (a.task.old?.length) {
    await saveGen(row, { ...gen, alt: { ...a, task: { ...a.task, status: "failed" } } });
    return "none";
  }
  const task: GenTask = { uuid: crypto.randomUUID(), at: now(), status: "running", old: [a.task.uuid], ...(a.task.retakes && { retakes: a.task.retakes }) };
  if (await saveGen(row, { ...gen, alt: { ...a, task } })) await submitPreview(withAlt(gen, a), webhookUrl(row.id), task.uuid).catch(() => {});
  return "running";
}

/** The first version can't be made: the second one takes its place, if there is one (or it is still coming). */
async function takeAlt(row: OrderRow): Promise<PreviewState | null> {
  const gen = row.gen!;
  const a = gen.alt;
  if (a?.url) return finishPreview(row, { ...withAlt(gen, a), alt: undefined }, a.url);
  return a?.task.status === "running" ? { stage: "glazba", seconds: 0 } : null;
}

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
  // Stuck or failed while the second version is ready: the buyer hears that one now instead of waiting for retries.
  const trouble = r.state === "failed" || (r.state === "running" && ageS(task.at) > STUCK_S);
  if (trouble && gen.alt?.url) return (await takeAlt(row)) ?? making;
  if (r.state === "running") {
    if (ageS(task.at) > STUCK_S && (await retry(row, "preview", "zapelo"))) return making;
    if (ageS(task.at) > MUSIC_TIMEOUT_S) {
      const other = await takeAlt(row);
      if (other) return other;
      await toManual(row, "glazba nije stigla na vrijeme");
      return { stage: "rucno" };
    }
    return making;
  }
  if (r.state === "failed") {
    if (await retry(row, "preview", r.error)) return making;
    const other = await takeAlt(row);
    if (other) return other;
    await toManual(row, `Runware: ${r.error}`);
    return { stage: "rucno" };
  }

  const again = await retake(task, r.url);
  if (again) {
    const next: GenState = { ...gen, seed: again.seed, preview: again.task };
    if (await saveGen(row, next, {}, "preview_url=is.null")) await submitPreview(next, webhookUrl(row.id), again.task.uuid).catch(() => {});
    return making;
  }

  // Done: keep the file ourselves (Runware links expire), then e-mail it, once.
  const url = (await keepFile(r.url, "pregledi", `${row.id}-${crypto.randomUUID().slice(0, 12)}.mp3`)) ?? r.url;
  return finishPreview(row, { ...gen, preview: { ...task, status: "done" } }, url);
}

/** Stores the finished preview with the order and e-mails it, once. */
async function finishPreview(row: OrderRow, gen: GenState, url: string): Promise<PreviewState> {
  const done: GenState = { ...gen, stage: "gotovo" };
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

/**
 * After payment: extend the preview the buyer took into the full song. The task is saved before it is sent, so it can't
 * get lost; if Runware doesn't take it, the next check sends it again. False when it couldn't be saved (checkUnfinished
 * then starts it later).
 */
export async function startFull(paid: OrderRow): Promise<boolean> {
  const task: GenTask = { uuid: crypto.randomUUID(), at: now(), status: "running" };
  const row = await editGen(paid.id, (r) => (r.gen && !r.gen.full ? { gen: { ...r.gen, full: task } } : null), "song_url=is.null");
  if (!row) return !!(await getOrder(paid.id))?.gen?.full;
  const t = taken(row);
  await twice(() => submitFull(t.row, t.gen, webhookUrl(row.id), task.uuid)).catch((e) =>
    console.error(`[gen] ${row.id} full song not accepted yet:`, e instanceof Error ? e.message : e),
  );
  return true;
}

/**
 * Safety net: previews and paid songs nobody is watching any more (the page is closed and the background work ran out
 * of time or crashed). Runs from /api/pjesma/provjera and, while there are visitors, from the statistics beacon.
 */
export async function checkUnfinished() {
  if (!genEnabled()) return;
  await Promise.all(
    (await unfinishedOrders()).map(async (row) => {
      try {
        if (row.status === "ceka_uplatu") {
          if (row.gen?.stage === "tekst" || row.gen?.stage === "glazba") await previewStatus(row);
        } else if (row.gen?.full) {
          if (row.gen.full.status === "running") await advanceFull(row);
        } else if (row.status === "placeno" && ageS(row.paid_at ?? undefined) > 60 && autoFullPossible(row)) {
          await startFull(row);
        }
      } catch (e) {
        console.error(`[gen] ${row.id} check failed:`, e instanceof Error ? e.message : e);
      }
    }),
  );
}

let lastCheck = 0;
/** At most once a minute per server instance. */
export async function checkUnfinishedSometimes() {
  if (Date.now() - lastCheck < 60_000) return;
  lastCheck = Date.now();
  await checkUnfinished().catch((e) => console.error("[gen] check failed:", e instanceof Error ? e.message : e));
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
    const updated = await editGen(row.id, (r) =>
      r.song_url || r.gen?.full?.uuid !== task.uuid || r.gen.full.status === "failed" ? null : { gen: { ...r.gen, full: { ...task, status: "failed", error: reason } } },
    );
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
  if (!won) {
    const saved = (await getOrder(row.id))?.song_url;
    return saved ? { stage: "gotovo", url: saved } : { stage: "running" }; // saved by another request, or try again
  }
  const pdfUrl = hasLyricsPdf(won) ? lyricsPdfUrl(won.id) : undefined;
  await Promise.all([
    sendMail({ to: won.customer_email, replyTo: ownerAddress(), ...songReadyEmail(won, url, gen.title, pdfUrl) }),
    sendMail({ to: ownerAddress(), replyTo: won.customer_email, ...songOwnerEmail(won, url, pdfUrl) }),
  ]);
  return { stage: "gotovo", url };
}
