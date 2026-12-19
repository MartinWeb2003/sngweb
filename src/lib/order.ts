import { freeExpress, musicStyles, occasions, siteConfig, songPrice } from "@/config/site";
import type { OrderLine, OrderPayload } from "@/types/order";

/** Price breakdown, shared by the form (live total) and the API route (authoritative total). */
export function priceLines(opts: { video: boolean; express: boolean }): OrderLine[] {
  const p = siteConfig.pricing;
  const song = songPrice();
  const lines: OrderLine[] = [
    { label: "Personalizirana pjesma (MP3)", price: song, ...(song < p.baseSong && { was: p.baseSong }) },
  ];
  if (opts.video) lines.push({ label: "Animirani video / video pozivnica (MP4)", price: p.videoAddon });
  if (opts.express)
    lines.push(
      freeExpress(opts.video)
        ? { label: "Hitna izrada (isporuka isti dan), gratis uz video", price: 0, was: p.expressAddon }
        : { label: "Hitna izrada (isporuka isti dan)", price: p.expressAddon },
    );
  return lines;
}

export const totalOf = (lines: OrderLine[]) => lines.reduce((s, l) => s + l.price, 0);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type FieldErrors = Partial<Record<keyof OrderPayload, string>>;

/** Validates the order. Only recipient, story and e-mail are required. Messages are in Croatian. */
export function validateOrder(o: Partial<OrderPayload>): FieldErrors {
  const e: FieldErrors = {};
  if (o.occasion && !(occasions as readonly string[]).includes(o.occasion)) e.occasion = "Odaberi prigodu s popisa.";
  if (!o.recipientName?.trim()) e.recipientName = "Upiši ime slavljenika ili primatelja.";
  else if (o.recipientName.length > 80) e.recipientName = "Ime je predugo.";
  if (o.musicStyle && !(musicStyles as readonly string[]).includes(o.musicStyle))
    e.musicStyle = "Odaberi stil s popisa.";
  if (!o.storyDetails?.trim()) e.storyDetails = "Napiši barem nešto o osobi ili prigodi, može i jedna riječ.";
  else if (o.storyDetails.length > 3000) e.storyDetails = "Opis je predug (max 3000 znakova).";
  if (o.eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(o.eventDate)) e.eventDate = "Neispravan datum.";
  if (o.customerName && o.customerName.length > 80) e.customerName = "Ime je predugo.";
  if (!o.customerEmail?.trim() || !EMAIL_RE.test(o.customerEmail.trim()))
    e.customerEmail = "Upiši ispravnu e-mail adresu.";
  if (o.customerPhone && !/^[+\d\s()/-]{6,20}$/.test(o.customerPhone.trim()))
    e.customerPhone = "Neispravan broj mobitela.";
  return e;
}

/** Local date (YYYY-MM-DD) n days from today. */
export function isoDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Optional fields left empty read as "po vašem izboru" in summaries and e-mails. */
export const orDefault = (v: string | undefined) => (v && v.trim() ? v : "po vašem izboru");

export function formatDateHr(iso?: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${Number(d)}. ${Number(m)}. ${y}.`;
}

/** Meta event ids for order events, shared by the browser pixel and the Conversions API so Meta counts each once. */
export const orderEventId = (kind: "ic" | "lead" | "purchase", orderId: string) => `${kind}.${orderId.replace(/^#/, "")}`;
