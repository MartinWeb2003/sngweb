import "server-only";
import type { OrderPayload } from "@/types/order";
import { cleanStory } from "@/config/packages";
import { louderMp3, quietOpening } from "./mp3gain";
import type { Directions } from "./sound";
import { DELIVERED_VISIBLE_DAYS, type OrderStatus } from "./status";

/**
 * Minimal Supabase (PostgREST) client for the `orders` table, see supabase/orders.sql.
 * Uses the secret / service-role key, so it must only run on the server.
 */

export type { OrderStatus };

export interface OrderRow {
  id: string;
  created_at: string;
  status: OrderStatus;
  paid_at: string | null;
  started_at?: string | null;
  delivered_at?: string | null;
  total_eur: number;
  /** From supabase/007_packages.sql (absent until it runs; then the package is tagged in front of the story). */
  package?: string | null;
  video: boolean;
  express: boolean;
  recipient_name: string;
  story: string;
  occasion: string | null;
  music_style: string | null;
  event_date: string | null;
  customer_name: string | null;
  customer_email: string;
  customer_phone: string | null;
  // From supabase/003_ads_tracking.sql (absent until that migration runs).
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  fbclid?: string | null;
  landing_page?: string | null;
  tracking_consent?: boolean | null;
  meta_fbp?: string | null;
  meta_fbc?: string | null;
  client_ip?: string | null;
  client_ua?: string | null;
  source_url?: string | null;
  // From supabase/004_payment_reminders.sql: ids of the scheduled "please pay" e-mails.
  reminder_ids?: string[] | null;
  // From supabase/008_preview.sql.
  flow?: "preview" | "pay" | null;
  preview_url?: string | null;
  preview_sent_at?: string | null;
  gen?: GenState | null;
  song_url?: string | null;
  song_sent_at?: string | null;
}

/** One music task at Runware. */
export interface GenTask {
  uuid: string;
  at: string;
  status: "running" | "done" | "failed";
  error?: string;
  /** Earlier tasks for the same song that failed or got stuck; a late one that still finishes is used. */
  old?: string[];
  /** New takes made because the singer came in too late. */
  retakes?: number;
}

/** The sound of the second version and its task. url is set once it is stored. */
export interface GenAlt extends Pick<GenState, "style" | "negative" | "bpm" | "key" | "meter" | "production" | "voice" | "seed" | "preview_seconds" | "arc" | "directions"> {
  task: GenTask;
  url?: string;
}

/** Automatic song state (orders.gen, from 008_preview.sql). See lib/songgen.ts. */
export interface GenState {
  stage: "tekst" | "glazba" | "gotovo" | "rucno";
  at: string;
  title?: string;
  style?: string;
  /** Extra negative prompt for the chosen genre (keeps a ballad from turning into dance pop and so on). */
  negative?: string;
  bpm?: number;
  key?: string;
  /** Beats per bar, when the production is not in 4 (waltz, 6/8). */
  meter?: number;
  /** Picked production and singer from sound.ts (missing on songs made before it). */
  production?: string;
  voice?: string;
  /** How the whole song grows (music prompt of the full song only). */
  arc?: string;
  /** Directions for the section tags of the music model; the stored lyrics keep plain [chorus] tags. */
  directions?: Directions;
  /** Ids of the ideas used (song-ideas.ts), so the same buyer gets others next time. */
  recipe?: string[];
  seed?: number;
  /** Intro + chorus with the name: the preview. */
  preview_lyrics?: string;
  /** Length of the preview in seconds (missing on previews made before 23 Dec 2026, which were 30 s). */
  preview_seconds?: number;
  /** Everything after the preview chorus, for the full song. */
  rest_lyrics?: string;
  /** Shorter ending for the mini package. */
  mini_rest_lyrics?: string;
  preview?: GenTask;
  full?: GenTask;
  /** The recipient's name as it goes after "za" (accusative: Ljerka → Ljerku). */
  name_acc?: string;
  /** Second version of the preview: the same lyrics with another arrangement and singer. */
  alt?: GenAlt;
  /** The version the buyer took ("b" = alt; missing = the first one). */
  pick?: "b";
  /** What the buyer wrote on the gift page (/poklon). */
  gift?: { from?: string; message?: string };
  /** Goes up with every save, so two requests never overwrite each other's changes (patchGen). */
  v?: number;
  /** Bought the lyrics PDF add-on (config/packages LYRICS_PDF). */
  pdf?: boolean;
  error?: string;
}

/** Ad attribution and Meta matching data saved with an order (columns from 003_ads_tracking.sql). */
export interface OrderTracking {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  fbclid: string | null;
  landing_page: string | null;
  tracking_consent: boolean;
  meta_fbp: string | null;
  meta_fbc: string | null;
  client_ip: string | null;
  client_ua: string | null;
  source_url: string | null;
}

// Accepts both "https://x.supabase.co" and the REST URL "https://x.supabase.co/rest/v1/".
const url = () => process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;

export const dbEnabled = () => !!(url() && key());

async function rest(path: string, init: RequestInit & { prefer?: string } = {}) {
  const k = key()!;
  const headers: Record<string, string> = { apikey: k, "Content-Type": "application/json" };
  // Legacy service_role keys are JWTs and also go in Authorization; new sb_secret_ keys only need `apikey`.
  if (k.startsWith("eyJ")) headers.Authorization = `Bearer ${k}`;
  if (init.prefer) headers.Prefer = init.prefer;
  return fetch(`${url()}/rest/v1/${path}`, { ...init, headers, cache: "no-store" });
}

/** Strips the leading "#" used for display: "#PJ-8370" → "PJ-8370". */
export const dbId = (orderId: string) => orderId.replace(/^#/, "");

export async function insertOrder(
  orderId: string,
  o: OrderPayload,
  total: number,
  tracking?: OrderTracking,
  flow?: "preview" | "pay",
): Promise<"ok" | "duplicate" | "error"> {
  let row: Record<string, unknown> = {
    id: dbId(orderId),
    total_eur: total,
    package: o.package,
    ...(flow && { flow }),
    video: o.video,
    express: o.express,
    recipient_name: o.recipientName,
    story: o.storyDetails,
    occasion: o.occasion || null,
    music_style: o.musicStyle || null,
    event_date: o.eventDate || null,
    customer_name: o.customerName || null,
    customer_email: o.customerEmail,
    customer_phone: o.customerPhone || null,
    ...tracking,
  };
  const post = () => rest("orders", { method: "POST", prefer: "return=minimal", body: JSON.stringify(row) });

  // A migration that has not run yet → PostgREST rejects the unknown column. Drop it and try again, so an
  // order is never lost to a missing column (007: package, 003: tracking, 008: flow).
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await post();
    if (res.ok) return "ok";
    if (res.status === 409) return "duplicate";
    const text = await res.text();
    if (res.status !== 400 || !/column|PGRST204/i.test(text)) {
      console.error("[db] insert failed:", res.status, text);
      return "error";
    }
    if (/package/i.test(text) && "package" in row) {
      console.warn("[db] package column missing, run supabase/008_preview.sql. Tagging the story instead.");
      const { package: pkg, ...rest } = row;
      row = { ...rest, story: `[paket:${pkg}] ${cleanStory(String(rest.story))}` };
    } else if (/flow/i.test(text) && "flow" in row) {
      console.warn("[db] flow column missing, run supabase/008_preview.sql.");
      const { flow: _f, ...rest } = row;
      void _f;
      row = rest;
    } else if (tracking && "utm_source" in row) {
      console.warn("[db] tracking columns missing, run supabase/003_ads_tracking.sql. Saving order without them.");
      row = Object.fromEntries(Object.entries(row).filter(([k]) => !(k in tracking)));
    } else {
      console.error("[db] insert failed:", res.status, text);
      return "error";
    }
  }
  return "error";
}

/**
 * Stores the preview link on an order. Returns false when it could not be saved (008_preview.sql not run):
 * the preview e-mail still goes out, the /pregled page then reads the link from its own URL.
 */
export async function savePreview(id: string, previewUrl: string, reminderIds: string[] = []): Promise<boolean> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}`, {
    method: "PATCH",
    body: JSON.stringify({ preview_url: previewUrl, preview_sent_at: new Date().toISOString(), ...(reminderIds.length && { reminder_ids: reminderIds }) }),
  });
  if (!res.ok) console.error("[db] saving preview failed (run supabase/008_preview.sql):", res.status, await res.text());
  return res.ok;
}

/** Uploads a preview file to the public "pregledi" bucket (008_preview.sql) and returns its public URL. */
export async function uploadPreview(id: string, file: Blob, ext: string): Promise<string | { error: string }> {
  const rand = crypto.randomUUID().slice(0, 8);
  const name = `${dbId(id)}-${rand}.${ext}`;
  const k = key()!;
  const headers: Record<string, string> = { apikey: k, "Content-Type": file.type || "application/octet-stream", "x-upsert": "true" };
  if (k.startsWith("eyJ")) headers.Authorization = `Bearer ${k}`;
  const res = await fetch(`${url()}/storage/v1/object/pregledi/${name}`, { method: "POST", headers, body: file, cache: "no-store" });
  if (!res.ok) {
    const text = await res.text();
    console.error("[db] preview upload failed:", res.status, text);
    return { error: /bucket/i.test(text) ? "Spremnik 'pregledi' ne postoji. Pokreni supabase/008_preview.sql." : `Upload nije uspio (${res.status}).` };
  }
  return `${url()}/storage/v1/object/public/pregledi/${name}`;
}

export async function getOrder(id: string): Promise<OrderRow | null> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}&select=*`);
  if (!res.ok) {
    console.error("[db] read failed:", res.status, await res.text());
    return null;
  }
  const rows = (await res.json()) as OrderRow[];
  return rows[0] ?? null;
}

/** Like getOrder, but throws when the database can't be read, so a payment is never mistaken for an unknown order. */
export async function getOrderOrThrow(id: string): Promise<OrderRow | null> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}&select=*`);
  if (!res.ok) throw new Error(`[db] read failed: ${res.status}`);
  return ((await res.json()) as OrderRow[])[0] ?? null;
}

/** Marks a pending order as paid. Returns the updated row, or null if it was already paid. Throws when the save fails. */
export async function markPaid(id: string): Promise<OrderRow | null> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}&status=eq.ceka_uplatu`, {
    method: "PATCH",
    prefer: "return=representation",
    body: JSON.stringify({ status: "placeno", paid_at: new Date().toISOString() }),
  });
  if (!res.ok) {
    throw new Error(`[db] marking paid failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
  const rows = (await res.json()) as OrderRow[];
  return rows[0] ?? null;
}

/** Orders for the admin board: everything not delivered, plus deliveries from the last few days. */
export async function listOrders(): Promise<{ ok: true; rows: OrderRow[] } | { ok: false; error: string }> {
  const since = new Date(Date.now() - DELIVERED_VISIBLE_DAYS * 86_400_000).toISOString();
  const q = new URLSearchParams({
    select: "*",
    or: `(status.neq.isporuceno,delivered_at.gte."${since}")`,
    order: "created_at.desc",
    limit: "500",
  });
  const res = await rest(`orders?${q}`);
  if (!res.ok) {
    const text = await res.text();
    console.error("[db] list failed:", res.status, text);
    return { ok: false, error: text };
  }
  return { ok: true, rows: (await res.json()) as OrderRow[] };
}

/** Moves an order to another board column and stamps the matching timestamps. */
export async function updateStatus(prev: OrderRow, status: OrderStatus): Promise<OrderRow | null> {
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { status };
  if (status === "ceka_uplatu") Object.assign(patch, { paid_at: null, started_at: null, delivered_at: null });
  if (status === "placeno") Object.assign(patch, { paid_at: prev.paid_at ?? now, started_at: null, delivered_at: null });
  if (status === "u_izradi")
    Object.assign(patch, { paid_at: prev.paid_at ?? now, started_at: prev.started_at ?? now, delivered_at: null });
  if (status === "isporuceno")
    Object.assign(patch, { paid_at: prev.paid_at ?? now, started_at: prev.started_at ?? now, delivered_at: now });

  const res = await rest(`orders?id=eq.${encodeURIComponent(prev.id)}`, {
    method: "PATCH",
    prefer: "return=representation",
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    console.error("[db] status update failed:", res.status, await res.text());
    return null;
  }
  const rows = (await res.json()) as OrderRow[];
  return rows[0] ?? null;
}

/** Remembers the scheduled reminder e-mails of an order, so they can be cancelled once it is paid. */
export async function saveReminderIds(id: string, ids: string[]): Promise<boolean> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}`, {
    method: "PATCH",
    body: JSON.stringify({ reminder_ids: ids }),
  });
  if (!res.ok) console.error("[db] saving reminder ids failed:", res.status, await res.text());
  return res.ok;
}

/**
 * PATCHes an order. `where` adds PostgREST filters (e.g. "preview_url=is.null") so only one of two racing
 * requests wins; returns the updated row, or null when nothing matched or the update failed.
 */
export async function patchOrder(id: string, patch: Record<string, unknown>, where = ""): Promise<OrderRow | null> {
  const res = await rest(`orders?id=eq.${encodeURIComponent(dbId(id))}${where ? `&${where}` : ""}`, {
    method: "PATCH",
    prefer: "return=representation",
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    console.error("[db] patch failed:", res.status, await res.text());
    return null;
  }
  const rows = (await res.json()) as OrderRow[];
  return rows[0] ?? null;
}

/**
 * Saves orders.gen made from `row`. Returns null when someone else saved it since the row was read (or the save
 * failed): the caller then leaves it to the next check, or reads the order again.
 */
export const patchGen = (row: OrderRow, gen: GenState, extra: Record<string, unknown> = {}, where = "") =>
  patchOrder(row.id, { ...extra, gen: { ...gen, v: (row.gen?.v ?? 0) + 1 } }, `gen->>v=${row.gen?.v ? `eq.${row.gen.v}` : "is.null"}${where && `&${where}`}`);

/** Reads the order, applies `change` and saves it, again when someone else was faster. Null: nothing to change or not saved. */
export async function editGen(
  id: string,
  change: (row: OrderRow) => { gen: GenState; extra?: Record<string, unknown> } | null,
  where = "",
): Promise<OrderRow | null> {
  for (let i = 0; i < 5; i++) {
    const row = await getOrder(id);
    const next = row && change(row);
    if (!next) return null;
    const won = await patchGen(row, next.gen, next.extra, where);
    if (won) return won;
  }
  return null;
}

/** Automatic orders of the last days that may still need work: a preview or a paid song that isn't stored yet. */
export async function unfinishedOrders(): Promise<OrderRow[]> {
  const since = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const q = new URLSearchParams({
    select: "*",
    gen: "not.is.null",
    song_url: "is.null",
    or: `(and(status.eq.ceka_uplatu,preview_url.is.null,created_at.gte."${since}"),and(status.neq.ceka_uplatu,paid_at.gte."${since}"))`,
    order: "created_at.asc",
    limit: "50",
  });
  const res = await rest(`orders?${q}`);
  if (!res.ok) {
    console.error("[db] unfinished list failed:", res.status, await res.text());
    return [];
  }
  return (await res.json()) as OrderRow[];
}

/** The songs this buyer already got from us (newest first), so the next one can be different. Never blocks an order. */
export async function earlierSongs(row: OrderRow): Promise<{ title: string; chorus: string; sound: string; used: string[] }[]> {
  if (!row.customer_email) return [];
  const q = new URLSearchParams({ select: "id,gen", customer_email: `eq.${row.customer_email}`, "gen->>title": "not.is.null", order: "created_at.desc", limit: "6" });
  const res = await rest(`orders?${q}`);
  if (!res.ok) return [];
  return ((await res.json()) as Pick<OrderRow, "id" | "gen">[])
    .filter((o) => o.id !== row.id && o.gen?.title)
    .map(({ gen }) => ({
      title: gen!.title!,
      chorus: (gen!.preview_lyrics ?? "").replace(/^\s*\[chorus[^\]]*\]\s*/i, "").split(/\n\s*(?:\n|\[)/)[0].replace(/\s*\n\s*/g, " / "),
      sound: (gen!.style ?? "").slice(0, 220),
      used: [gen!.production, gen!.voice, gen!.alt?.production, gen!.alt?.voice, ...(gen!.recipe ?? [])].filter((x): x is string => !!x),
    }));
}

/** Number of orders matching PostgREST filters (for the generation limits). -1 when the count failed. */
export async function countOrders(filters: string): Promise<number> {
  const res = await rest(`orders?select=id&${filters}`, { method: "HEAD", prefer: "count=exact" });
  const total = res.headers.get("content-range")?.split("/")[1];
  return res.ok && total ? Number(total) : -1;
}

/** Whether a finished preview starts without the singer (false when it can't be checked). */
export async function opensQuietly(srcUrl: string): Promise<boolean> {
  try {
    const src = await fetch(srcUrl, { cache: "no-store" });
    return src.ok && quietOpening(new Uint8Array(await src.arrayBuffer()));
  } catch {
    return false;
  }
}

/** Downloads a Runware song (its URL expires), makes it as loud as other music and keeps it in a public bucket. */
export async function keepFile(srcUrl: string, bucket: "pregledi" | "pjesme", name: string): Promise<string | null> {
  const src = await fetch(srcUrl, { cache: "no-store" }).catch(() => null);
  if (!src?.ok) {
    console.error("[db] download for storage failed:", src?.status, srcUrl.slice(0, 80));
    return null;
  }
  const k = key()!;
  const headers: Record<string, string> = { apikey: k, "Content-Type": src.headers.get("content-type") || "audio/mpeg", "x-upsert": "true" };
  if (k.startsWith("eyJ")) headers.Authorization = `Bearer ${k}`;
  const res = await fetch(`${url()}/storage/v1/object/${bucket}/${name}`, { method: "POST", headers, body: new Blob([louderMp3(new Uint8Array(await src.arrayBuffer())) as Uint8Array<ArrayBuffer>]), cache: "no-store" });
  if (!res.ok) {
    console.error(`[db] upload to ${bucket} failed (run supabase/008_preview.sql):`, res.status, await res.text());
    return null;
  }
  return `${url()}/storage/v1/object/public/${bucket}/${name}`;
}
