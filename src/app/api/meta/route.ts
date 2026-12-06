import { after } from "next/server";
import { capiEnabled, requestContext, sendCapiEvent, type CapiEventName } from "@/lib/meta-capi";

/**
 * Browser events (PageView, ViewContent) → Meta Conversions API, with the same event_id the pixel used.
 * Order events are sent by /api/order and Purchase by the "mark paid" actions, so they are not accepted here.
 * Only forwards for visitors whose mp_consent cookie says they accepted.
 */
const ALLOWED: CapiEventName[] = ["PageView", "ViewContent"];

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

export async function POST(req: Request) {
  const ctx = requestContext(req);
  if (!ctx.consent || !capiEnabled()) return new Response(null, { status: 204 });

  let raw: Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }

  const name = raw.event_name as CapiEventName;
  const eventId = str(raw.event_id, 100);
  if (!ALLOWED.includes(name) || !eventId) return new Response(null, { status: 400 });

  // Only plain numbers / short strings from the browser go into custom_data.
  const customData: Record<string, unknown> = {};
  if (raw.custom_data && typeof raw.custom_data === "object") {
    for (const [k, v] of Object.entries(raw.custom_data as Record<string, unknown>).slice(0, 10)) {
      if (typeof v === "number" && Number.isFinite(v)) customData[k.slice(0, 40)] = v;
      else if (typeof v === "string") customData[k.slice(0, 40)] = v.slice(0, 100);
    }
  }

  after(() =>
    sendCapiEvent({
      name,
      eventId,
      sourceUrl: str(raw.event_source_url, 500),
      ctx: { ...ctx, fbc: ctx.fbc ?? str(raw.fbc, 600) },
      customData,
    }),
  );
  return new Response(null, { status: 204 });
}
