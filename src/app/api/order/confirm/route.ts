import { after } from "next/server";
import { dbEnabled, getOrder, markPaid } from "@/lib/db";
import { paidEmail } from "@/lib/email";
import { cancelMails, sendMail } from "@/lib/mail";
import { sendPurchaseEvent } from "@/lib/purchase";
import { verifyOrder } from "@/lib/sign";

/**
 * Owner clicked "Potvrdi uplatu" on /potvrda. POST only, so mail scanners that open links can't confirm by accident.
 * Marks the order paid and e-mails the customer, then redirects back to the confirmation page.
 */
export async function POST(req: Request) {
  const form = await req.formData();
  const id = String(form.get("id") ?? "");
  const t = String(form.get("t") ?? "");
  const back = (result: string) =>
    Response.redirect(new URL(`/potvrda?id=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}&r=${result}`, req.url), 303);

  if (!dbEnabled() || !verifyOrder(id, t)) return new Response("Neispravan link.", { status: 403 });

  const row = await markPaid(id);
  if (!row) {
    const existing = await getOrder(id);
    return back(existing && existing.status !== "ceka_uplatu" ? "vec" : "greska");
  }

  after(() => sendPurchaseEvent(row));
  // Paid: the scheduled "please pay" reminders must not go out.
  await cancelMails(row.reminder_ids ?? []);

  const mail = paidEmail({
    orderId: `#${row.id}`,
    recipientName: row.recipient_name,
    customerName: row.customer_name,
    total: row.total_eur,
    express: row.express,
    video: row.video,
  });
  const sent = await sendMail({ to: row.customer_email, ...mail });
  return back(sent ? "ok" : "ok-bez-maila");
}
