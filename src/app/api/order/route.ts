import { after } from "next/server";
import { occasionCategory, revolutPayUrl, siteConfig } from "@/config/site";
import { customerEmail, ownerEmail, previewOwnerEmail, previewReceivedEmail, reminderEmail } from "@/lib/email";
import { dbEnabled, insertOrder, saveReminderIds, type OrderTracking } from "@/lib/db";
import { canCancelMails, cancelMails, scheduleMail, sendMail, ownerAddress } from "@/lib/mail";
import { confirmEnabled, confirmUrl, payLinkUrl, previewPageUrl } from "@/lib/sign";
import { genEnabled, PER_EMAIL_DAILY, previewsToday, underDailyCap } from "@/lib/songgen";
import { markWriting, startPreview } from "@/lib/autosong";
import { openCheckout, paymentProvider } from "@/lib/checkout";
import { requestContext, sendCapiEvent } from "@/lib/meta-capi";
import { recordEvent, requestFacts } from "@/lib/analytics-server";
import { orderEventId, priceLines, totalOf, validateOrder } from "@/lib/order";
import { forWhom } from "@/lib/names";
import { DEFAULT_PACKAGE, packageById } from "@/config/packages";
import { readTestName, TEST_PRICE } from "@/lib/test-order";
import type { OrderPayload, OrderResponse } from "@/types/order";

/** Writing the lyrics runs after the response (after()), and takes up to a minute. */
export const maxDuration = 300;

const str = (v: unknown, max = 3000) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Very small in-memory rate limit (per server instance): 5 orders / 10 min / IP. */
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

function newOrderId() {
  return `#${siteConfig.orderPrefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

/** Ad info and (only with cookie consent) Meta matching data to store with the order. */
function trackingFor(req: Request, raw: Record<string, unknown>): OrderTracking {
  const ctx = requestContext(req);
  const a = (raw.attribution && typeof raw.attribution === "object" ? raw.attribution : {}) as Record<string, unknown>;
  const opt = (v: unknown, max = 200) => str(v, max) || null;
  const fbc = ctx.consent ? ctx.fbc || str(raw.fbc, 600) || undefined : undefined;
  return {
    utm_source: opt(a.utm_source),
    utm_medium: opt(a.utm_medium),
    utm_campaign: opt(a.utm_campaign),
    utm_content: opt(a.utm_content),
    fbclid: opt(a.fbclid, 500),
    landing_page: opt(a.landing, 300),
    tracking_consent: ctx.consent,
    meta_fbp: ctx.consent ? ctx.fbp ?? null : null,
    meta_fbc: fbc ?? null,
    client_ip: ctx.consent ? ctx.ip ?? null : null,
    client_ua: ctx.consent ? str(ctx.ua, 500) || null : null,
    source_url: ctx.consent ? str(req.headers.get("referer"), 500) || null : null,
  };
}

/** "Please pay" reminders: an hour after the order, then the next day. */
const REMINDER_DELAYS_MS = [60 * 60_000, 24 * 60 * 60_000];

/**
 * Schedules the reminder e-mails and stores their ids on the order. If the ids can't be stored the
 * reminders are cancelled again: a reminder we can't cancel would reach people who already paid.
 */
async function scheduleReminders(orderId: string, order: OrderPayload, total: number) {
  if (!(await canCancelMails())) return;
  const ids = (
    await Promise.all(
      REMINDER_DELAYS_MS.map((ms, i) =>
        scheduleMail(
          { to: order.customerEmail, replyTo: ownerAddress(), ...reminderEmail({ orderId, order, total, step: (i + 1) as 1 | 2 }) },
          new Date(Date.now() + ms),
        ),
      ),
    )
  ).filter((id): id is string => !!id);
  if (ids.length && !(await saveReminderIds(orderId, ids))) await cancelMails(ids);
}

const json = (body: OrderResponse, status = 200) => Response.json(body, { status });

export async function POST(req: Request) {
  let raw: Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    return json({ ok: false, error: "Neispravan zahtjev." }, 400);
  }

  const pkg = packageById(str(raw.package, 20)) ?? packageById(DEFAULT_PACKAGE)!;
  const order: OrderPayload = {
    package: pkg.id,
    video: pkg.video,
    express: pkg.express,
    occasion: str(raw.occasion, 60),
    recipientName: str(raw.recipientName, 80),
    musicStyle: str(raw.musicStyle, 60),
    storyDetails: str(raw.storyDetails),
    eventDate: str(raw.eventDate, 10) || undefined,
    customerName: str(raw.customerName, 80),
    customerEmail: str(raw.customerEmail, 200),
    customerPhone: str(raw.customerPhone, 20) || undefined,
  };

  // Secret test code in the name field: 0,50 €, labelled TEST, no ad tracking (lib/test-order.ts).
  const test = readTestName(order.recipientName);
  if (test) Object.assign(order, { recipientName: test.name, customerName: test.code });

  // Honeypot filled in → pretend success, send nothing.
  if (str(raw.website)) {
    return json({ ok: true, orderId: newOrderId(), total: 0, lines: [], emailed: false });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (rateLimited(ip)) {
    return json({ ok: false, error: "Previše narudžbi u kratkom vremenu. Pokušaj ponovno za nekoliko minuta." }, 429);
  }

  const fields = validateOrder(order);
  if (Object.keys(fields).length > 0) {
    return json({ ok: false, error: "Provjeri označena polja.", fields }, 422);
  }

  const tracking = trackingFor(req, raw);
  order.attribution = {
    utm_source: tracking.utm_source ?? undefined,
    utm_medium: tracking.utm_medium ?? undefined,
    utm_campaign: tracking.utm_campaign ?? undefined,
    utm_content: tracking.utm_content ?? undefined,
    landing: tracking.landing_page ?? undefined,
  };

  // "Poslušaj prije plaćanja": save the order, send no checkout; we send a preview and the customer pays from it.
  const flow = siteConfig.preview.enabled && raw.flow === "preview" ? "preview" : "pay";

  // Automatic preview (Claude + Runware) unless switched off, over today's cap, or this address asked too often.
  let auto = flow === "preview" && genEnabled();
  if (auto) {
    if ((await previewsToday(order.customerEmail)) >= PER_EMAIL_DAILY) {
      return json({ ok: false, error: `Na ovu adresu danas smo već poslali ${PER_EMAIL_DAILY} pregleda. Za još jednu pjesmu piši nam na ${siteConfig.ownerEmail}.` }, 429);
    }
    if (!(await underDailyCap())) auto = false;
  }

  // Automatic previews never start as a video order: the buyer picks the package (video or not) on /pregled
  // after hearing the preview. Until then it is saved as the song-only package, so nothing waits on the owner.
  if (auto && order.package !== "pozivnica") {
    const song = packageById("pjesma")!;
    Object.assign(order, { package: song.id, video: song.video, express: song.express });
  }

  const lines = test ? [{ label: "TEST", price: TEST_PRICE }] : priceLines(order); // server-side price, never trust the client total
  const total = totalOf(lines);

  // Save the order as "čeka uplatu". Retry on the rare order-ID collision.
  let orderId = newOrderId();
  let stored = false;
  if (dbEnabled()) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const r = await insertOrder(orderId, order, total, tracking, flow);
      if (r === "duplicate") {
        orderId = newOrderId();
        continue;
      }
      stored = r === "ok";
      break;
    }
    // Revolut mode: the owner e-mail below still carries the full order. Online checkout refuses below.
    if (!stored) console.error(`[order] ${orderId} was not saved to the database`);
  }

  // Meta Conversions API: same event ids as the browser pixel fires before the redirect to payment.
  if (tracking.tracking_consent && !test) {
    const ctx = {
      ip: tracking.client_ip ?? undefined,
      ua: tracking.client_ua ?? undefined,
      fbp: tracking.meta_fbp ?? undefined,
      fbc: tracking.meta_fbc ?? undefined,
    };
    const customData = {
      currency: "EUR",
      value: total,
      content_type: "product",
      content_ids: [order.video ? "pjesma-video" : "pjesma"],
      content_category: occasionCategory(order.occasion),
      num_items: 1,
    };
    const common = { sourceUrl: tracking.source_url ?? siteConfig.siteUrl, ctx, email: order.customerEmail, phone: order.customerPhone, customData };
    after(() =>
      Promise.all([
        // Also for preview orders: the Meta campaign optimises for InitiateCheckout, and sending the order is the
        // step that starts a purchase now (Purchase still fires only on payment).
        sendCapiEvent({ name: "InitiateCheckout", eventId: orderEventId("ic", orderId), ...common }),
        sendCapiEvent({ name: "Lead", eventId: orderEventId("lead", orderId), ...common }),
      ]),
    );
  }

  const provider = paymentProvider();
  if (stored && total > 0 && !test) {
    const facts = requestFacts(req);
    after(() => recordEvent({ name: "order", path: "/", props: { iznos: total, video: order.video, express: order.express, tok: flow }, ...facts }));
  }

  if (flow === "preview") {
    const tryAgain = `Pokušaj ponovno za minutu ili nam piši na ${siteConfig.ownerEmail}.`;
    // The preview e-mail later needs the saved order (and its pay link), so don't accept one we couldn't save.
    if (dbEnabled() && !stored) return json({ ok: false, error: `Narudžbu trenutno ne možemo zaprimiti. ${tryAgain}` }, 503);
    if (auto && stored) {
      // The page the buyer waits on: it shows progress, then plays the preview and the packages.
      await markWriting(orderId).catch(() => null); // startPreview does it again if this failed
      after(() => startPreview(orderId));
      return json({ ok: true, orderId, total, lines, emailed: false, preview: true, previewPage: previewPageUrl(orderId), provider, test: !!test });
    }
    const input = { orderId, order, lines, total };
    const ownerSent = await sendMail({ to: ownerAddress(), replyTo: order.customerEmail, ...previewOwnerEmail(input) });
    if (!ownerSent && process.env.RESEND_API_KEY && !stored) return json({ ok: false, error: `Narudžbu nismo uspjeli poslati. ${tryAgain}` }, 502);
    const emailed = await sendMail({ to: order.customerEmail, replyTo: ownerAddress(), ...previewReceivedEmail(input) });
    return json({ ok: true, orderId, total, lines, emailed, preview: true, provider, test: !!test });
  }

  // PayPal / Stripe: nothing is confirmed here. The order waits unpaid in the database, nobody gets an
  // order e-mail, and the buyer goes straight to payment. Only a payment the provider confirms (and that
  // covers the full amount) confirms the order: see lib/fulfill.ts.
  if (provider !== "revolut") {
    const tryAgain = `Pokušaj ponovno za minutu ili nam piši na ${siteConfig.ownerEmail}.`;
    // Without the saved order a payment could not be matched to it, so don't take one.
    if (!stored) return json({ ok: false, error: `Narudžbu trenutno ne možemo zaprimiti. ${tryAgain}` }, 503);
    const payUrl = await openCheckout({
      orderId,
      song: `Pjesma ${forWhom(order.recipientName)}`,
      customerEmail: order.customerEmail,
      lines,
    });
    if (!payUrl) return json({ ok: false, error: `Plaćanje se trenutno ne može otvoriti, narudžba nije poslana. ${tryAgain}` }, 502);
    if (total > 0) after(() => scheduleReminders(orderId, order, total));
    const payLink = confirmEnabled() ? payLinkUrl(orderId) : payUrl;
    return json({ ok: true, orderId, total, lines, emailed: false, payUrl, payLink, provider, test: !!test });
  }

  // Revolut: no automatic payment confirmation exists, so the owner gets the order now (marked unpaid,
  // with a "Potvrdi uplatu" button) and the customer gets payment instructions.
  const owner = ownerEmail({
    orderId,
    order,
    lines,
    total,
    confirmUrl: stored && confirmEnabled() ? confirmUrl(orderId) : undefined,
  });
  const customer = customerEmail({ orderId, order, lines, total });

  const ownerSent = await sendMail({ to: ownerAddress(), replyTo: order.customerEmail, ...owner });
  if (!ownerSent && process.env.RESEND_API_KEY && !stored) {
    return json(
      { ok: false, error: `Narudžbu nismo uspjeli poslati. Pokušaj ponovno ili nam piši na ${siteConfig.ownerEmail}.` },
      502,
    );
  }
  const emailed = await sendMail({ to: order.customerEmail, replyTo: ownerAddress(), ...customer });
  if (stored && emailed && total > 0) after(() => scheduleReminders(orderId, order, total));

  return json({ ok: true, orderId, total, lines, emailed, payUrl: revolutPayUrl(orderId), payLink: revolutPayUrl(orderId), provider, test: !!test });
}
