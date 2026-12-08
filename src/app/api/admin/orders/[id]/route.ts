import { after } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { dbEnabled, getOrder, updateStatus } from "@/lib/db";
import { paidEmail } from "@/lib/email";
import { cancelMails, sendMail } from "@/lib/mail";
import { sendPurchaseEvent } from "@/lib/purchase";
import { isStatus } from "@/lib/status";

/**
 * Board move: PATCH { status } for one order. Moving an order out of "Čeka uplatu" counts as confirming
 * the payment, so the customer gets the same "Uplata primljena" e-mail as with the e-mail button.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: "Nisi prijavljen." }, { status: 401 });
  if (!dbEnabled()) return Response.json({ error: "Baza nije spojena." }, { status: 503 });

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { status?: unknown };
  if (!isStatus(body.status)) return Response.json({ error: "Nepoznat status." }, { status: 400 });

  const prev = await getOrder(id);
  if (!prev) return Response.json({ error: "Narudžba ne postoji." }, { status: 404 });
  if (prev.status === body.status) return Response.json({ order: prev, emailed: false });

  const row = await updateStatus(prev, body.status);
  if (!row) {
    return Response.json(
      { error: "Spremanje nije uspjelo. Jesi li pokrenuo supabase/002_admin_board.sql u Supabaseu?" },
      { status: 502 },
    );
  }

  let emailed = false;
  if (prev.status === "ceka_uplatu" && row.status !== "ceka_uplatu") {
    after(() => sendPurchaseEvent(row));
    // Paid: the scheduled "please pay" reminders must not go out.
    await cancelMails(prev.reminder_ids ?? []);
    emailed = await sendMail({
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
  }
  return Response.json({ order: row, emailed });
}
