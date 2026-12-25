import type { GenState } from "./db";
import { packageOfRow } from "@/config/packages";

export const GIFT_LIMITS = { from: 40, message: 400 };

/** The full lyrics as people read them: no [section] tags, a blank line between sections. */
export function fullLyrics(r: { package?: string | null; gen?: GenState | null }) {
  const g = r.gen;
  if (!g?.preview_lyrics) return "";
  const rest = packageOfRow(r)?.id === "mini" ? g.mini_rest_lyrics || g.rest_lyrics : g.rest_lyrics;
  return `${g.preview_lyrics}\n\n${rest ?? ""}`
    .replace(/^\s*\[[^\]]*\]\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
