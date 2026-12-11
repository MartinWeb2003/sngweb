import { formatPrice, paymentNote, recipientLine, revolutPayUrl, siteConfig } from "@/config/site";
import type { OrderLine, OrderPayload } from "@/types/order";
import type { OrderRow } from "./db";
import { confirmEnabled, payLinkUrl } from "./sign";
import { checkoutMethods, onlineCheckout } from "./checkout";
import { formatDateHr, orDefault, priceLines } from "./order";
import { isTestOrder } from "./test-order";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const nl2br = (s: string) => esc(s).replace(/\r?\n/g, "<br>");

interface EmailInput {
  orderId: string;
  order: OrderPayload;
  lines: OrderLine[];
  total: number;
  /** Signed "Potvrdi uplatu" link (owner e-mail only), present when the database is set up. */
  confirmUrl?: string;
}

function row(label: string, value: string) {
  return `<tr><td style="padding:6px 12px 6px 0;color:#7a6a5f;vertical-align:top;white-space:nowrap">${label}</td><td style="padding:6px 0;color:#1b1512">${value}</td></tr>`;
}

function shell(title: string, body: string) {
  return `<!doctype html><html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fbf5ec;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:20px 12px">
<div style="font-weight:700;font-size:20px;color:#1b1512;margin-bottom:18px">${esc(siteConfig.brandName)}</div>
<div style="background:#fff;border-radius:16px;padding:20px;border:1px solid #efe3d3">
<h1 style="margin:0 0 16px;font-size:20px;color:#1b1512">${title}</h1>
${body}
</div></div></body></html>`;
}

function priceTable(lines: OrderLine[], total: number) {
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 4px;font-size:14px">
${lines.map((l) => `<tr><td style="padding:4px 12px 4px 0;vertical-align:top">${esc(l.label)}</td><td style="padding:4px 0;text-align:right;vertical-align:top;white-space:nowrap;width:1%">${formatPrice(l.price)}</td></tr>`).join("")}
<tr><td style="padding:8px 0;border-top:1px solid #efe3d3;font-weight:700">Ukupno za uplatu</td><td style="padding:8px 0;border-top:1px solid #efe3d3;text-align:right;font-weight:700;color:#d8442a;white-space:nowrap;width:1%">${formatPrice(total)}</td></tr>
</table>`;
}

/** "How to recognise the payment" box + the one-click confirm button, at the top of the owner e-mail. */
function matchBlock(orderId: string, order: OrderPayload, total: number, confirmUrl?: string) {
  const who = order.customerName ? `${esc(order.customerName)}, ` : "";
  return `<div style="border:2px solid #ef5a3c;border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:14px;line-height:1.55">
<div style="font-weight:700;margin-bottom:6px">Kako prepoznati uplatu</div>
${
  onlineCheckout()
    ? `Online plaćanje (Stripe ili PayPal) označi narudžbu plaćenom samo od sebe. Ako kupac plati Revolutom, traži <b>${formatPrice(total)}</b> s opisom <b>${esc(paymentNote(orderId))}</b>.<br>`
    : `U Revolutu traži uplatu od <b>${formatPrice(total)}</b> s opisom <b>${esc(paymentNote(orderId))}</b>.<br>`
}
Kupac: ${who}${esc(order.customerEmail)}
${
  confirmUrl
    ? `<p style="margin:14px 0 0"><a href="${esc(confirmUrl)}" style="display:inline-block;background:#1b1512;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:999px">Potvrdi uplatu</a></p>
<p style="margin:8px 0 0;font-size:12px;color:#7a6a5f">Klikni tek kad vidiš novac u Revolutu. Kupac tada automatski dobiva mail da je uplata primljena.</p>`
    : ""
}
</div>`;
}

/** "meta / paid / Bozic TEST / reel-baka-v2", or "" when the order did not come from a tagged link. */
export function adSource(a?: OrderPayload["attribution"]) {
  if (!a) return "";
  return [a.utm_source, a.utm_medium, a.utm_campaign, a.utm_content].filter(Boolean).join(" / ");
}

/** The order itself (package, story, customer, prices): the body of both owner e-mails. */
function briefHtml(order: OrderPayload, lines: OrderLine[], total: number) {
  return `<table style="border-collapse:collapse;font-size:14px;margin-bottom:12px">
${row("Paket", order.video ? "Pjesma + animirani video" : "Pjesma (MP3)")}
${row("Hitna izrada", order.express ? "<b style='color:#d8442a'>DA, isporuka isti dan</b>" : "ne")}
${row("Prigoda", esc(orDefault(order.occasion)))}
${row("Za koga", `<b>${esc(order.recipientName)}</b>`)}
${row("Stil", esc(orDefault(order.musicStyle)))}
${order.eventDate ? row("Datum proslave", formatDateHr(order.eventDate)) : ""}
</table>
<div style="background:#fbf5ec;border-radius:12px;padding:14px;font-size:14px;line-height:1.55;margin-bottom:16px"><div style="color:#7a6a5f;margin-bottom:4px">Priča</div>${nl2br(order.storyDetails)}</div>
<table style="border-collapse:collapse;font-size:14px;margin-bottom:12px">
${row("Kupac", esc(order.customerName || "(ime nije upisano)"))}
${row("E-mail", `<a href="mailto:${esc(order.customerEmail)}">${esc(order.customerEmail)}</a>`)}
${order.customerPhone ? row("Mobitel", `<a href="tel:${esc(order.customerPhone.replace(/\s/g, ""))}">${esc(order.customerPhone)}</a>`) : ""}
${adSource(order.attribution) ? row("Oglas", esc(adSource(order.attribution))) : ""}
${order.attribution?.landing ? row("Stranica", esc(order.attribution.landing)) : ""}
</table>
${priceTable(lines, total)}
<p style="font-size:12px;color:#7a6a5f;margin-top:16px">Odgovori na ovaj mail i odgovor ide izravno kupcu.</p>`;
}

function briefText(order: OrderPayload, total: number) {
  return [
    `Paket: ${order.video ? "pjesma + video" : "pjesma"}${order.express ? " + HITNO" : ""}`,
    `Prigoda: ${orDefault(order.occasion)}`,
    `Za koga: ${order.recipientName}`,
    `Stil: ${orDefault(order.musicStyle)}`,
    order.eventDate ? `Datum: ${formatDateHr(order.eventDate)}` : "",
    `Priča:\n${order.storyDetails}`,
    `Kupac: ${order.customerName || "(bez imena)"} <${order.customerEmail}> ${order.customerPhone ?? ""}`,
    adSource(order.attribution) ? `Oglas: ${adSource(order.attribution)}` : "",
    `Ukupno: ${formatPrice(total)}`,
  ];
}

/** A saved order as the payload the e-mails use. */
function rowToOrder(r: OrderRow): OrderPayload {
  return {
    video: r.video,
    express: r.express,
    occasion: r.occasion ?? "",
    recipientName: r.recipient_name,
    musicStyle: r.music_style ?? "",
    storyDetails: r.story,
    eventDate: r.event_date ?? undefined,
    customerName: r.customer_name ?? "",
    customerEmail: r.customer_email,
    customerPhone: r.customer_phone ?? undefined,
    attribution: {
      utm_source: r.utm_source ?? undefined,
      utm_medium: r.utm_medium ?? undefined,
      utm_campaign: r.utm_campaign ?? undefined,
      utm_content: r.utm_content ?? undefined,
      landing: r.landing_page ?? undefined,
    },
  };
}

/**
 * Revolut mode only: the owner gets the order when it comes in, with how to recognise the transfer and
 * the "Potvrdi uplatu" button. With PayPal/Stripe the owner hears about an order only once it is paid.
 */
export function ownerEmail({ orderId, order, lines, total, confirmUrl }: EmailInput) {
  const subject = `Nova narudžba ${orderId} (NIJE PLAĆENA): ${order.occasion || "pjesma"} za ${order.recipientName} (${formatPrice(total)})${order.express ? " | HITNO" : ""}`;
  const html = shell(`Nova narudžba ${esc(orderId)}, čeka uplatu`, `${matchBlock(orderId, order, total, confirmUrl)}\n${briefHtml(order, lines, total)}`);
  const text = [
    `Nova narudžba ${orderId}, NIJE JOŠ PLAĆENA`,
    ...briefText(order, total),
    `U Revolutu traži uplatu od ${formatPrice(total)} s opisom "${paymentNote(orderId)}". Ne kreći s izradom dok je ne vidiš.`,
    confirmUrl ? `Potvrdi uplatu: ${confirmUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { subject, html, text };
}

const paidAt = (r: OrderRow) =>
  new Date(r.paid_at ?? Date.now()).toLocaleString("hr-HR", { timeZone: "Europe/Zagreb", dateStyle: "short", timeStyle: "short" });

/** To the owner when PayPal/Stripe has confirmed the payment: this is the real "new order" e-mail. */
export function paidOwnerEmail(r: OrderRow, via: string) {
  const order = rowToOrder(r);
  const orderId = `#${r.id}`;
  const total = r.total_eur;
  const preko = via === "PayPal" ? "PayPala" : via === "Stripe" ? "Stripea" : via;
  const test = isTestOrder(r);
  const subject = `${test ? "TEST " : ""}PLAĆENO ${formatPrice(total)}: ${order.occasion || "pjesma"} za ${order.recipientName} (${orderId})${order.express ? " | HITNO" : ""}`;
  const banner = `<div style="border:2px solid #16a34a;background:#f0fdf4;border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:14px;line-height:1.55">
<div style="font-weight:700;color:#15803d;margin-bottom:4px">Plaćeno ${formatPrice(total)} preko ${esc(preko)}</div>
${esc(via)} je potvrdio plaćanje (${esc(paidAt(r))}). Narudžba je potvrđena, kupac je dobio potvrdu i možeš krenuti s izradom.${
    order.express ? `<br><b style="color:#d8442a">HITNO: isporuka isti dan.</b>` : ""
  }${test ? `<br><b style="color:#d8442a">TEST narudžba (tajni kod), ne radi pjesmu.</b>` : ""}
</div>`;
  const html = shell(`Nova plaćena narudžba ${esc(orderId)}`, `${banner}\n${briefHtml(order, priceLines({ ...order, test }), total)}`);
  const text = [`PLAĆENO ${formatPrice(total)} preko ${preko}: narudžba ${orderId} je potvrđena, kreni s izradom.`, ...briefText(order, total)]
    .filter(Boolean)
    .join("\n");
  return { subject, html, text };
}

/** Plain-text version of the pay link. */
function payTextLine(orderId: string, total: number) {
  if (onlineCheckout() && confirmEnabled()) return ` Plati ovdje: ${payLinkUrl(orderId)}`;
  return siteConfig.paymentDetails.revolutLink ? ` Plati ovdje: ${revolutPayUrl(orderId)} (upiši ${formatPrice(total)}, opis je već upisan).` : "";
}

/** Stripe or PayPal: one button to a fresh checkout with the amount filled in. */
function onlineBlock(orderId: string, total: number) {
  return `<p style="margin:0 0 8px"><a href="${esc(payLinkUrl(orderId))}" style="display:inline-block;background:#ef5a3c;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Dovrši plaćanje (${formatPrice(total)})</a></p>
<p style="margin:0;font-size:12px;color:#7a6a5f">${checkoutMethods()}. Iznos je već upisan.</p>`;
}

function paymentBlock(orderId: string, total: number) {
  if (onlineCheckout() && confirmEnabled()) return onlineBlock(orderId, total);
  const pd = siteConfig.paymentDetails;
  const rows = [
    pd.iban && row("IBAN", `<b>${esc(pd.iban)}</b>`),
    pd.recipient && row("Primatelj", esc(pd.recipient)),
    pd.keksPayPhone && row("KEKS Pay", esc(pd.keksPayPhone)),
    pd.revolutTag && row("Revolut", esc(pd.revolutTag)),
  ].filter(Boolean);
  if (!siteConfig.showPaymentDetailsOnConfirm || (rows.length === 0 && !pd.revolutLink)) {
    return `<p style="font-size:14px;line-height:1.55">Javit ćemo ti se na ovaj e-mail unutar 1 sata s detaljima za uplatu.</p>`;
  }
  const button = pd.revolutLink
    ? `<p style="margin:0 0 14px"><a href="${esc(revolutPayUrl(orderId))}" style="display:inline-block;background:#ef5a3c;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Plati ${formatPrice(total)}</a></p><p style="margin:-6px 0 14px;font-size:12px;color:#7a6a5f">Kartica, Apple Pay ili Revolut, preko službenog Revolut linka. ${esc(recipientLine())}</p>`
    : "";
  return `${button}<p style="font-size:14px;margin:0 0 6px">Uplati <b>${formatPrice(total)}</b>${button ? " preko gumba iznad" : ""}${button && rows.length ? " ili izravno" : ""}. ${button ? "Opis plaćanja s brojem narudžbe već je upisan na Revolut stranici, samo ga nemoj brisati. Ako plaćaš izravno, upiši ga sam:" : "U opis plaćanja upiši broj narudžbe:"}</p>
<table style="border-collapse:collapse;font-size:14px">${rows.join("")}${row("Opis plaćanja", esc(paymentNote(orderId)))}</table>
<p style="font-size:13px;color:#7a6a5f;margin-top:10px">Čim vidimo uplatu, krećemo s izradom.</p>`;
}

/**
 * "You didn't finish paying" reminder for an unpaid order. Scheduled with Resend when the order comes in
 * (step 1 after an hour, step 2 the next day) and cancelled as soon as the order is paid.
 */
export function reminderEmail({ orderId, order, total, step }: { orderId: string; order: OrderPayload; total: number; step: 1 | 2 }) {
  const who = esc(order.recipientName);
  const subject =
    (isTestOrder(order) ? "[TEST] " : "") +
    (step === 1
      ? `Narudžba ${orderId} još nije potvrđena: plaćanje nije dovršeno`
      : `Zadnji podsjetnik: pjesma za ${order.recipientName} još nije naručena`);
  const intro =
    step === 1
      ? `Započeo/la si narudžbu pjesme za <b>${who}</b>, ali plaćanje nije dovršeno. Zato narudžba <b>${esc(orderId)}</b> još nije potvrđena i s izradom nismo krenuli. Dovrši plaćanje od <b>${formatPrice(total)}</b> i odmah krećemo.`
      : `Narudžba <b>${esc(orderId)}</b>, pjesma za <b>${who}</b>, i dalje nije plaćena pa je nismo počeli raditi. Ako je još želiš, plaćanje od <b>${formatPrice(total)}</b> traje minutu. Ako si se predomislio/la, ovaj mail slobodno zanemari, ništa nisi dužan/na.`;
  const html = shell(
    step === 1 ? "Plaćanje nije dovršeno" : "Pjesma još nije naručena",
    `<p style="font-size:15px;line-height:1.6;margin:0 0 16px">${intro}</p>
<div style="margin:0 0 16px">${paymentBlock(orderId, total)}</div>
<p style="font-size:14px;line-height:1.55">Zapelo je kod plaćanja ili imaš pitanje? Samo odgovori na ovaj mail, pomoći ćemo.</p>
<p style="font-size:14px;margin-top:16px">Pozdrav,<br>${esc(siteConfig.brandName)}</p>`,
  );
  const pay = payTextLine(orderId, total);
  const text = `Narudžba ${orderId} (pjesma za ${order.recipientName}) još nije potvrđena jer plaćanje od ${formatPrice(total)} nije dovršeno.${pay} ${onlineCheckout() ? "" : recipientLine()} Pitanja? Odgovori na ovaj mail.`;
  return { subject, html, text };
}

/** Revolut mode only: sent when the order comes in, with how to pay. Not a confirmation. */
export function customerEmail({ orderId, order, lines, total }: EmailInput) {
  const eta = order.express ? siteConfig.delivery.express : `za ${siteConfig.delivery.standard}`;
  const subject = `Narudžba ${orderId} još nije potvrđena: uplati ${formatPrice(total)}`;
  const html = shell(
    `Još samo uplata${order.customerName ? `, ${esc(order.customerName)}` : ""}`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 14px">Tvoja narudžba <b>${esc(orderId)}</b> čeka uplatu: pjesma za <b>${esc(order.recipientName)}</b> (${esc(orDefault(order.occasion))}, stil ${esc(orDefault(order.musicStyle))}). Gotov${order.video ? " MP3 i MP4 stižu" : " MP3 stiže"} na ovaj e-mail ${eta} od uplate. Narudžba je potvrđena i s izradom krećemo tek kad vidimo uplatu.</p>
<div style="margin:0 0 16px">${paymentBlock(orderId, total)}</div>
${priceTable(lines, total)}
<p style="font-size:14px;line-height:1.55;margin-top:16px">Želiš nešto dodati u priču? Samo odgovori na ovaj mail.</p>
<p style="font-size:14px;margin-top:16px">Pozdrav,<br>${esc(siteConfig.brandName)}</p>`,
  );
  const pay = payTextLine(orderId, total);
  const text = `Tvoja narudžba ${orderId} (pjesma za ${order.recipientName}) čeka uplatu od ${formatPrice(total)}.${pay} S izradom krećemo čim platiš. Odgovori na ovaj mail ako želiš nešto dodati.`;
  return { subject, html, text };
}

/** The order confirmation to the customer, sent only once the payment is confirmed (online or by the owner). */
export function paidEmail(r: OrderRow) {
  const orderId = `#${r.id}`;
  const eta = r.express ? siteConfig.delivery.express : `za ${siteConfig.delivery.standard}`;
  const files = r.video ? "MP3 i MP4 stižu" : "MP3 stiže";
  const subject = `${isTestOrder(r) ? "[TEST] " : ""}Narudžba potvrđena: pjesma za ${r.recipient_name} (${orderId})`;
  const html = shell(
    `Hvala${r.customer_name ? `, ${esc(r.customer_name)}` : ""}! Narudžba je potvrđena`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 14px">Plaćanje od <b>${formatPrice(r.total_eur)}</b> je uspjelo i tvoja narudžba <b>${esc(orderId)}</b> je potvrđena. Krećemo s izradom pjesme za <b>${esc(r.recipient_name)}</b>.</p>
<table style="border-collapse:collapse;font-size:14px;margin:0 0 14px">
${row("Paket", r.video ? "Pjesma + animirani video" : "Pjesma (MP3)")}
${row("Prigoda", esc(orDefault(r.occasion ?? "")))}
${row("Stil", esc(orDefault(r.music_style ?? "")))}
${r.express ? row("Hitna izrada", "da") : ""}
${row("Plaćeno", `<b>${formatPrice(r.total_eur)}</b>`)}
</table>
<p style="font-size:15px;line-height:1.6;margin:0 0 14px">Gotov${r.video ? "i" : ""} ${files} na ovaj e-mail ${eta}.</p>
<p style="font-size:14px;line-height:1.55;margin-top:16px">Želiš nešto dodati u priču ili ispraviti ime? Samo odgovori na ovaj mail.</p>
<p style="font-size:14px;margin-top:16px">Pozdrav,<br>${esc(siteConfig.brandName)}</p>`,
  );
  const text = `Narudžba ${orderId} je potvrđena: plaćanje od ${formatPrice(r.total_eur)} je uspjelo. Krećemo s izradom pjesme za ${r.recipient_name}; gotov${r.video ? "i" : ""} ${files} na ovaj e-mail ${eta}. Želiš nešto dodati? Odgovori na ovaj mail.`;
  return { subject, html, text };
}
