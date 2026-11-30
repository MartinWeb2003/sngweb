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
