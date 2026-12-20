import "server-only";
import type { OrderRow } from "./db";
import { previewReadyEmail, previewReminderEmail } from "./email";
import { canCancelMails, cancelMails, ownerAddress, scheduleMail, sendMail } from "./mail";
import { previewPageUrl } from "./sign";

/**
 * One follow-up, 3 hours after the preview, while the song is still fresh. Cancelled once the order is paid,
 * which needs a Full access Resend key (with a sending-only key no follow-up is scheduled at all).
 */
const REMINDER_DELAYS_MS = [3 * 3600_000];

/**
 * E-mails the customer the /pregled page and schedules the follow-up (replacing earlier ones). Returns whether the
 * e-mail went out and the ids of the scheduled follow-ups (store them, or cancel them if they can't be stored).
 */
export async function sendPreviewMails(row: OrderRow, previewUrl: string) {
  const pageUrl = previewPageUrl(row.id, previewUrl);
  const emailed = await sendMail({ to: row.customer_email, replyTo: ownerAddress(), ...previewReadyEmail(row, pageUrl) });
  await cancelMails(row.reminder_ids ?? []);
  let ids: string[] = [];
  if (await canCancelMails()) {
    ids = (
      await Promise.all(
        REMINDER_DELAYS_MS.map((ms, i) =>
          scheduleMail({ to: row.customer_email, replyTo: ownerAddress(), ...previewReminderEmail(row, pageUrl, (i + 1) as 1 | 2) }, new Date(Date.now() + ms)),
        ),
      )
    ).filter((x): x is string => !!x);
  }
  return { emailed, ids, pageUrl };
}
