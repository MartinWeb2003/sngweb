import "server-only";
import { after } from "next/server";
import { recordEvent } from "./analytics-server";
import { getOrderOrThrow, markPaid, type OrderRow } from "./db";
import { paidEmail, paidOwnerEmail, paymentProblemEmail } from "./email";
import { cancelMails, ownerAddress, sendMail } from "./mail";
import { sendPurchaseEvent } from "./purchase";
import { isTestOrder } from "./test-order";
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
 * e-mails go out once. Throws when the database can't be read or written: the webhooks then answer with an error,
 * and Stripe / PayPal send the payment again until it is saved.
 */
export async function fulfillPaid(orderId: string, paid: VerifiedPayment): Promise<"paid" | "already" | "missing" | "mismatch"> {
  const prev = await getOrderOrThrow(orderId);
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
  const test = isTestOrder(row);
  if (!test) after(() => recordEvent({ name: "paid", props: { iznos: Number(row.total_eur), preko: paid.via, video: row.video, express: row.express, tok: row.flow ?? "", paket: row.package ?? "" } }));
  const songSoon = await startPaidSong(row);
  const owner = paidOwnerEmail(row, paid.via);
  await Promise.all([
    sendMail({ to: row.customer_email, replyTo: ownerAddress(), ...paidEmail(row, { songSoon }) }),
    sendMail({ to: ownerAddress(), replyTo: row.customer_email, ...owner, subject: `${test ? "TEST " : ""}${owner.subject}` }),
  ]);
  return "paid";
}

/**
 * Automatic preview orders: extend the preview into the full song now, then store and e-mail it as soon as it is ready,
 * without waiting for a page poll or Runware's webhook. True when the song is on its way.
 */
export async function startPaidSong(row: OrderRow): Promise<boolean> {
  if (!autoFullPossible(row) || !(await startFull(row))) return false;
  after(() => followFull(row.id));
  return true;
}

/** Money arrived but no order was confirmed with it: the owner has to look at it. Called from the webhooks only. */
export async function reportPayment(result: "missing" | "mismatch", orderId: string, paid: VerifiedPayment) {
  console.error(`[pay] ${paid.via}: ${paid.amount} ${paid.currency} for order ${orderId}: ${result}`);
  await sendMail({ to: ownerAddress(), ...paymentProblemEmail(result, orderId, paid) });
}
