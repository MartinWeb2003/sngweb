/**
 * Customer reviews shown in the "Što kažu kupci" section (components/Testimonials).
 * Only real reviews, copied as the customer wrote them. The section is hidden while this list is empty.
 * name: shown under the quote, e.g. "Ana, Zagreb" or "Marko K."; occasion is optional (small text after the name).
 */
export interface Testimonial {
  text: string;
  name: string;
  occasion?: string;
  stars?: 1 | 2 | 3 | 4 | 5;
}

export const testimonials: Testimonial[] = [
  // { text: "…", name: "Ana, Zagreb", occasion: "pjesma za mamin rođendan", stars: 5 },
];
