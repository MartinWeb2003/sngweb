import "server-only";
import { after } from "next/server";
import { recordEvent } from "./analytics-server";
import { markPaid, getOrder } from "./db";
import { paidEmail, paidOwnerEmail } from "./email";
import { cancelMails, ownerAddress, sendMail } from "./mail";
import { sendPurchaseEvent } from "./purchase";
import { autoFullPossible, followFull, startFull } from "./autosong";

/** What the payment provider says was actually paid (read from Stripe/PayPal server-side, never from the browser). */
export interface VerifiedPayment {
  amount: number;
  currency: string;
  via: "PayPal" | "Stripe";
}

/**
 * The only way an online payment confirms an order. Checks the amount against the order, marks it paid,
 * stops the reminders, then sends the confirmation to the customer and the "new paid order" e-mail to the
 * owner. Safe to call twice (return page + webhook): markPaid only changes orders still waiting, so the
 * e-mails go out once.
 */
export async function fulfillPaid(orderId: string, paid: VerifiedPayment): Promise<"paid" | "already" | "missing" | "mismatch"> {
  const prev = await getOrder(orderId);
  if (!prev) return "missing";
  if (prev.status !== "ceka_uplatu") return "already";
  // A payment for less than the order (or in another currency) never confirms it. This matters for PayPal:
  // its public client id lets anyone create their own small PayPal order carrying our order id.
  if (paid.currency.toUpperCase() !== "EUR" || Math.round(paid.amount * 100) < Math.round(prev.total_eur * 100)) {
    console.error(`[pay] ${paid.via} payment of ${paid.amount} ${paid.currency} does not cover order ${prev.id} (${prev.total_eur} EUR)`);
    return "mismatch";
  }

  const row = await markPaid(orderId);
  if (!row) return "already";
  await cancelMails(row.reminder_ids ?? []);
  after(() => sendPurchaseEvent(row));
  after(() => recordEvent({ name: "paid", props: { iznos: Number(row.total_eur), preko: paid.via, video: row.video, express: row.express, tok: row.flow ?? "", paket: row.package ?? "" } }));
  // Automatic preview orders: extend the preview into the full song now; it is e-mailed when ready (lib/autosong.ts).
  const songSoon = autoFullPossible(row) && (await startFull(row));
  // Store and e-mail the song as soon as it is ready, without waiting for a page poll or Runware's webhook.
  if (songSoon) after(() => followFull(row.id));
  await Promise.all([
    sendMail({ to: row.customer_email, replyTo: ownerAddress(), ...paidEmail(row, { songSoon }) }),
    sendMail({ to: ownerAddress(), replyTo: row.customer_email, ...paidOwnerEmail(row, paid.via) }),
  ]);
  return "paid";
}
