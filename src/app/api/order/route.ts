import { after } from "next/server";
import { revolutPayUrl, siteConfig } from "@/config/site";
import { customerEmail, ownerEmail, reminderEmail } from "@/lib/email";
import { dbEnabled, insertOrder, saveReminderIds, type OrderTracking } from "@/lib/db";
import { canCancelMails, cancelMails, scheduleMail, sendMail, ownerAddress } from "@/lib/mail";
import { confirmEnabled, confirmUrl, payLinkUrl } from "@/lib/sign";
import { createCheckout, paymentProvider } from "@/lib/stripe";
import { requestContext, sendCapiEvent } from "@/lib/meta-capi";
import { orderEventId, priceLines, totalOf, validateOrder } from "@/lib/order";
import type { OrderPayload, OrderResponse } from "@/types/order";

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

  const order: OrderPayload = {
    video: raw.video === true,
    express: raw.express === true,
    occasion: str(raw.occasion, 60),
    recipientName: str(raw.recipientName, 80),
    musicStyle: str(raw.musicStyle, 60),
    storyDetails: str(raw.storyDetails),
    eventDate: str(raw.eventDate, 10) || undefined,
    customerName: str(raw.customerName, 80),
    customerEmail: str(raw.customerEmail, 200),
    customerPhone: str(raw.customerPhone, 20) || undefined,
  };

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

  const lines = priceLines(order); // server-side price, never trust the client total
  const total = totalOf(lines);

  // Save the order as "čeka uplatu". Retry on the rare order-ID collision.
  let orderId = newOrderId();
  let stored = false;
  if (dbEnabled()) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const r = await insertOrder(orderId, order, total, tracking);
      if (r === "duplicate") {
        orderId = newOrderId();
        continue;
      }
      stored = r === "ok";
      break;
    }
    // A database hiccup must not lose the sale: the owner e-mail below still carries the full order.
    if (!stored) console.error(`[order] ${orderId} was not saved to the database`);
  }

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

  // The customer copy is a nice-to-have: with Resend's test sender (onboarding@resend.dev)
  // it only reaches your own address until you verify a domain, so a failure here is not fatal.
  const emailed = await sendMail({ to: order.customerEmail, replyTo: ownerAddress(), ...customer });

  // Only for stored orders: paying is what cancels them, and that needs the order in the database.
  if (stored && emailed && total > 0) after(() => scheduleReminders(orderId, order, total));

  // Meta Conversions API: same event ids as the browser pixel fires on the confirmation screen.
  if (tracking.tracking_consent) {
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
      content_category: order.occasion || "Ostalo",
      num_items: 1,
    };
    const common = { sourceUrl: tracking.source_url ?? siteConfig.siteUrl, ctx, email: order.customerEmail, phone: order.customerPhone, customData };
    after(() =>
      Promise.all([
        sendCapiEvent({ name: "InitiateCheckout", eventId: orderEventId("ic", orderId), ...common }),
        sendCapiEvent({ name: "Lead", eventId: orderEventId("lead", orderId), ...common }),
      ]),
    );
  }

  // Payment: a Stripe Checkout with the exact amount, or the revolut.me link while Stripe isn't set up.
  const provider = paymentProvider();
  const payLink = stored && confirmEnabled() ? payLinkUrl(orderId) : revolutPayUrl(orderId);
  let payUrl = revolutPayUrl(orderId);
  if (provider === "stripe") {
    payUrl =
      (await createCheckout({
        orderId,
        recipientName: order.recipientName,
        customerEmail: order.customerEmail,
        video: order.video,
        express: order.express,
      })) ?? payLink;
  }

  return json({ ok: true, orderId, total, lines, emailed, payUrl, payLink: provider === "stripe" ? payLink : revolutPayUrl(orderId), provider });
}
