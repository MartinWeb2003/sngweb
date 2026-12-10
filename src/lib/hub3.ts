/**
 * HUB3 2D barcode (PDF417) payload, the "slikaj i plati" code from Croatian payment slips.
 * Bank apps scan it and fill in the recipient, IBAN, amount and description.
 * Spec: HUB "Preporuke za 2D kod na nalozima za plaćanje" (HRVHUB30, 14 lines, PDF417, EC level 4).
 */
const clip = (s: string, n: number) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // banks differ on č/ć/š/ž/đ handling; plain ASCII is safest
    .replace(/[đĐ]/g, (c) => (c === "đ" ? "d" : "D"))
    .slice(0, n);

export function hub3Payload(o: {
  amountEur: number;
  recipient: string;
  recipientStreet?: string;
  recipientPlace?: string;
  iban: string;
  description: string;
  model?: string;
  reference?: string;
  purpose?: string;
}) {
  const cents = Math.round(o.amountEur * 100);
  return [
    "HRVHUB30",
    "EUR",
    String(cents).padStart(15, "0"),
    "", // payer name
    "", // payer street
    "", // payer place
    clip(o.recipient, 25),
    clip(o.recipientStreet ?? "", 25),
    clip(o.recipientPlace ?? "", 27),
    o.iban.replace(/\s/g, "").toUpperCase().slice(0, 34),
    o.model ?? "HR99",
    clip(o.reference ?? "", 22),
    o.purpose ?? "OTHR",
    clip(o.description, 35),
  ].join("\n");
}
