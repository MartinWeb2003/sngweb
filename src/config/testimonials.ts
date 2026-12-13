/**
 * Customer reviews shown in the "Što kažu kupci" section (components/Testimonials).
 * Only real reviews, copied as the customer wrote them. The section is hidden while this list is empty.
 * name (optional, "Kupac" when empty): shown under the quote, e.g. "Ana, Zagreb" or "Marko K."; occasion is optional (small text after the name).
 */
export interface Testimonial {
  text: string;
  name?: string;
  occasion?: string;
  stars?: 1 | 2 | 3 | 4 | 5;
}

export const testimonials: Testimonial[] = [
  { text: "Brza isporuka, preporuke." },
  { text: "Pjesma se svidjela majci", occasion: "pjesma za mamu" },
  { text: "Odličan poklon za samo 25 eura" },
  { text: "Sviđa mi se" },
  { text: "Preporuke, dobro smo se nasmijali", occasion: "šala za ekipu" },
  { text: "Dosta dobro, preporucit cu prijateljima" },
  { text: "Pristojni ljudi i brzo smo dobili pjesmu." },
];
