import "server-only";
import { Resend } from "resend";
import { siteConfig } from "@/config/site";

export const ownerAddress = () => process.env.OWNER_GMAIL || siteConfig.ownerEmail;

interface Mail {
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Sends through Resend. Without RESEND_API_KEY (local dev) it logs the e-mail instead and reports `false`.
 * Returns true when Resend accepted the message.
 */
export async function sendMail(mail: Mail): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`\n──────── E-MAIL (RESEND_API_KEY nije postavljen, nije poslan) ────────\nZa: ${mail.to}\nNaslov: ${mail.subject}\n\n${mail.text}\n`);
    return false;
  }
  const from = process.env.RESEND_FROM || `${siteConfig.brandName} <onboarding@resend.dev>`;
  const { error } = await new Resend(apiKey).emails.send({ from, ...mail });
  if (error) {
    console.error(`[mail] "${mail.subject}" to ${mail.to} failed:`, error);
    return false;
  }
  return true;
}

let cancelCheck: Promise<boolean> | null = null;

/**
 * Whether this API key may cancel scheduled e-mails. A "Sending access" key can schedule but not cancel,
 * and reminders we can't cancel would reach people who already paid. Checked once per server instance
 * by cancelling an id that doesn't exist: a restricted key answers 401, a full one 404.
 */
export function canCancelMails(): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return Promise.resolve(false);
  cancelCheck ??= new Resend(apiKey).emails
    .cancel("00000000-0000-0000-0000-000000000000")
    .then(({ error }) => {
      const ok = !error || error.name !== "restricted_api_key";
      if (!ok) console.warn("[mail] RESEND_API_KEY is sending-only, so payment reminders are off. Use a Full access key.");
      return ok;
    })
    .catch(() => false);
  return cancelCheck;
}

/**
 * Schedules an e-mail with Resend for later. Returns Resend's id (needed to cancel it), or null when
 * there is no API key or Resend refused it.
 */
export async function scheduleMail(mail: Mail, at: Date): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  const from = process.env.RESEND_FROM || `${siteConfig.brandName} <onboarding@resend.dev>`;
  const { data, error } = await new Resend(apiKey).emails.send({ from, ...mail, scheduledAt: at.toISOString() });
  if (error) {
    console.error(`[mail] scheduling "${mail.subject}" to ${mail.to} failed:`, error);
    return null;
  }
  return data?.id ?? null;
}

/** Cancels scheduled e-mails. Ones already sent or cancelled are skipped quietly. */
export async function cancelMails(ids: string[]) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || ids.length === 0) return;
  const resend = new Resend(apiKey);
  await Promise.all(
    ids.map(async (id) => {
      const { error } = await resend.emails.cancel(id);
      if (error) console.warn(`[mail] cancel ${id}:`, error.message);
    }),
  );
}
