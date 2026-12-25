import { after } from "next/server";
import { checkUnfinishedSometimes } from "@/lib/autosong";
import { appSource, BOT_UA, recordEvent, requestFacts, type EventName } from "@/lib/analytics-server";

/** Beacon endpoint for the cookieless analytics (src/lib/analytics.ts). Always answers 204. */

const CLIENT_EVENTS: EventName[] = ["pageview", "form_view", "form_start", "package_pick", "form_step", "preview_view", "preview_play", "preview_end", "preview_buy", "preview_inapp", "preview_version", "preview_why", "checkout_back", "gift_view", "gift_play", "gift_share"];
// The safety check below may store a finished song.
export const maxDuration = 60;

const PRIVATE = ["/admin", "/potvrda", "/api"];

const clip = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

function refHost(ref: string | null, ownHost: string) {
  if (!ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^(www|m|l|lm)\./, "");
    return h && h !== ownHost.replace(/^www\./, "") ? h : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const none = new Response(null, { status: 204 });
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua)) return none;

  const text = await req.text().catch(() => "");
  if (!text || text.length > 2000) return none;
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(text);
  } catch {
    return none;
  }

  const name = b.n as EventName;
  if (!CLIENT_EVENTS.includes(name)) return none;
  const path = clip(b.p, 200) ?? "/";
  if (PRIVATE.some((p) => path === p || path.startsWith(`${p}/`))) return none;

  const entry = b.e === true && name === "pageview";
  const host = new URL(req.url).hostname;
  const source = entry ? (clip(b.us, 60)?.toLowerCase() ?? appSource(ua) ?? refHost(clip(b.r, 500), host) ?? "direktno") : null;

  let props: Record<string, unknown> | null = null;
  if (b.pr && typeof b.pr === "object" && !Array.isArray(b.pr)) {
    props = {};
    for (const [k, v] of Object.entries(b.pr as Record<string, unknown>).slice(0, 8)) {
      if (["string", "number", "boolean"].includes(typeof v)) props[k.slice(0, 30)] = typeof v === "string" ? v.slice(0, 80) : v;
    }
  }

  await recordEvent({
    name,
    path,
    entry,
    source,
    campaign: entry ? clip(b.uc, 100) : null,
    props,
    ...requestFacts(req),
  });
  // Visitors keep the safety net running: songs nobody is watching any more get finished (at most once a minute).
  after(checkUnfinishedSometimes);
  return none;
}
