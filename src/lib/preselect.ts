import type { PreselectDetail } from "@/types/order";

export const PRESELECT_EVENT = "mp:preselect";

/** Pre-fills the order form (pricing cards, samples) and scrolls to it. Client-only. */
export function preselect(detail: PreselectDetail) {
  window.dispatchEvent(new CustomEvent<PreselectDetail>(PRESELECT_EVENT, { detail }));
  (document.getElementById("narudzba-forma") ?? document.getElementById("narudzba"))?.scrollIntoView({ behavior: "smooth", block: "start" });
}
