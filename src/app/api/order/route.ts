import { siteConfig } from "@/config/site";
import { customerEmail, ownerEmail } from "@/lib/email";
import { dbEnabled, insertOrder } from "@/lib/db";
import { sendMail, ownerAddress } from "@/lib/mail";
import { confirmEnabled, confirmUrl } from "@/lib/sign";
import { priceLines, totalOf, validateOrder } from "@/lib/order";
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

  const lines = priceLines(order); // server-side price, never trust the client total
  const total = totalOf(lines);

  // Save the order as "čeka uplatu". Retry on the rare order-ID collision.
  let orderId = newOrderId();
  let stored = false;
  if (dbEnabled()) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const r = await insertOrder(orderId, order, total);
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

  return json({ ok: true, orderId, total, lines, emailed });
}
