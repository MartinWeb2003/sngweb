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
  { name: "Marica", text: "Brza isporuka, preporuke." },
  { name: "Ante", text: "Pjesma se svidjela majci", occasion: "pjesma za mamu" },
  { name: "Karlo", text: "Odličan poklon za samo 25 eura" },
  { name: "Luka", text: "Sviđa mi se" },
  { name: "Lana", text: "Preporuke, dobro smo se nasmijali", occasion: "šala za ekipu" },
  { name: "Katica", text: "Dosta dobro, preporucit cu prijateljima" },
  { name: "Ivana", text: "Pristojni ljudi i brzo smo dobili pjesmu" },
];
