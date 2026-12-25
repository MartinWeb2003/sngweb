import { Lock } from "lucide-react";

/**
 * "Još u cijeloj pjesmi": the sections after the preview, each with its first line readable and the rest blurred,
 * so the buyer sees the full song keeps telling their story. The blurred lines are scrambled in the HTML too,
 * so the text can't be read from the page source.
 */

const LABEL: Record<string, string> = { chorus: "Refren", verse: "Strofa", "pre-chorus": "Prije refrena", bridge: "Prijelaz", outro: "Kraj" };

function sections(lyrics: string) {
  const out: { label: string; lines: string[] }[] = [];
  for (const raw of lyrics.split(/\r?\n/)) {
    const line = raw.trim();
    const tag = line.match(/^\[([a-z-]+)/i)?.[1]?.toLowerCase();
    if (tag) {
      out.push({ label: LABEL[tag] ?? "", lines: [] });
      continue;
    }
    if (line && out.length) out[out.length - 1].lines.push(line);
  }
  return out.filter((s) => s.label && s.lines.length);
}

/** Same word lengths, letters swapped for look-alike filler, so the blur looks like the real line. */
function scramble(line: string, seed: number) {
  const abc = "aeioursntlkmpdvjz";
  let i = seed;
  return line.replace(/\p{L}/gu, () => abc[(i = (i * 31 + 7) % 997) % abc.length]);
}

export function RestTeaser({ lyrics }: { lyrics: string }) {
  const secs = sections(lyrics);
  // The chorus the buyer already heard comes back; show the new parts first.
  const fresh = secs.filter((s) => s.label !== "Refren");
  if (!fresh.length) return null;
  return (
    <section className="mt-6 rounded-3xl border border-line bg-white p-5 sm:p-6">
      <h2 className="font-display text-xl font-extrabold">Još u cijeloj pjesmi</h2>
      <p className="mt-1 text-sm text-ink-soft">Pregled je tek početak. Pjesma dalje priča vašu priču:</p>
      <ol className="mt-4 space-y-4">
        {fresh.map((s, i) => (
          <li key={i} className="border-l-2 border-coral/40 pl-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-coral-dark">{s.label}</p>
            <p className="mt-1 font-medium leading-relaxed">{s.lines[0]}</p>
            {s.lines.length > 1 && (
              <p aria-hidden="true" className="select-none whitespace-pre-line leading-relaxed text-ink-soft blur-[5px]">
                {s.lines.slice(1, 4).map((l, j) => scramble(l, i * 13 + j + 3)).join("\n")}
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink">
        <Lock className="size-4 text-coral" aria-hidden="true" /> Cijeli tekst i pjesma otključavaju se nakon plaćanja.
      </p>
    </section>
  );
}
