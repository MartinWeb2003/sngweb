import "server-only";
import { after } from "next/server";
import { markPaid, getOrder } from "./db";
import { paidEmail } from "./email";
import { cancelMails, sendMail } from "./mail";
import { sendPurchaseEvent } from "./purchase";

/**
 * An order was paid (Stripe webhook or the thank-you page): mark it paid, stop the reminders, e-mail the
 * customer and tell Meta. Safe to call twice: markPaid only changes orders still waiting for payment,
 * so the e-mails go out once.
 */
export async function fulfillPaid(orderId: string): Promise<"paid" | "already" | "missing"> {
  const row = await markPaid(orderId);
  if (!row) {
    const existing = await getOrder(orderId);
    return existing && existing.status !== "ceka_uplatu" ? "already" : "missing";
  }
  await cancelMails(row.reminder_ids ?? []);
  after(() => sendPurchaseEvent(row));
  await sendMail({
    to: row.customer_email,
    ...paidEmail({
      orderId: `#${row.id}`,
      recipientName: row.recipient_name,
      customerName: row.customer_name,
      total: row.total_eur,
      express: row.express,
      video: row.video,
    }),
  });
  return "paid";
}
