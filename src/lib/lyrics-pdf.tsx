import "server-only";
import path from "node:path";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { siteConfig } from "@/config/site";
import { packageOfRow } from "@/config/packages";
import type { OrderRow } from "@/lib/db";
import { forWhomRow } from "@/lib/names";

/**
 * The lyrics PDF add-on: one A4 page, flat cream paper with the song title, who it's for and the lyrics in two
 * columns. Built from the lyrics already stored with the order (orders.gen), so no AI call is made.
 */

const fonts = path.join(process.cwd(), "src/assets/fonts");
let registered = false;
function registerFonts() {
  if (registered) return;
  Font.register({
    family: "Lora",
    fonts: [
      { src: path.join(fonts, "Lora_400Regular.ttf") },
      { src: path.join(fonts, "Lora_400Regular_Italic.ttf"), fontStyle: "italic" },
      { src: path.join(fonts, "Lora_600SemiBold.ttf"), fontWeight: 600 },
    ],
  });
  Font.register({ family: "Syne", src: path.join(fonts, "Syne_800ExtraBold.ttf"), fontWeight: 800 });
  // Lyrics lines must never be split into syllables.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

const C = { paper: "#FBF5EC", ink: "#1B1512", soft: "#7A6A5F", coral: "#EF5A3C", line: "#EADFCF" };

const s = StyleSheet.create({
  page: { backgroundColor: C.paper, paddingTop: 54, paddingBottom: 48, paddingHorizontal: 56, fontFamily: "Lora", color: C.ink },
  frame: { position: "absolute", top: 22, left: 22, right: 22, bottom: 22, borderWidth: 1, borderColor: C.line, borderRadius: 4 },
  brand: { fontFamily: "Syne", fontWeight: 800, fontSize: 10, color: C.coral, letterSpacing: 1.5 },
  kicker: { marginTop: 30, fontSize: 9.5, letterSpacing: 2.2, color: C.soft, textTransform: "uppercase" },
  title: { marginTop: 10, fontFamily: "Syne", fontWeight: 800, fontSize: 40, lineHeight: 1.08, letterSpacing: -0.5 },
  forLine: { marginTop: 12, fontSize: 14, fontStyle: "italic", color: C.soft },
  rule: { marginTop: 22, marginBottom: 30, width: 56, height: 3, backgroundColor: C.coral },
  cols: { flexDirection: "row", gap: 40, flexGrow: 1 },
  col: { flex: 1 },
  section: { marginBottom: 22 },
  label: { fontSize: 8.5, letterSpacing: 2, color: C.coral, textTransform: "uppercase", marginBottom: 6, fontWeight: 600 },
  lyric: { fontSize: 13.5, lineHeight: 1.6 },
  chorus: { fontSize: 13.5, lineHeight: 1.6, fontWeight: 600 },
  repeat: { fontSize: 12, fontStyle: "italic", color: C.soft },
  footer: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, fontSize: 8.5, color: C.soft },
});

const LABELS: Record<string, string> = {
  intro: "Uvod",
  verse: "Strofa",
  "pre-chorus": "Prije refrena",
  prechorus: "Prije refrena",
  chorus: "Refren",
  bridge: "Most",
  outro: "Kraj",
};

interface Section {
  label: string;
  chorus: boolean;
  lines: string[];
  /** A chorus already printed above: shown as "(refren)". */
  repeat?: boolean;
}

/** "[verse]\nline…" → sections; empty sections ([intro]) are dropped, repeated choruses are printed once. */
export function parseLyrics(text: string): Section[] {
  const out: Section[] = [];
  let cur: Section | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const tag = line.match(/^\[([^\]]+)\]$/);
    if (tag) {
      const k = tag[1].toLowerCase().replace(/\s*\d+$/, "").trim();
      cur = { label: LABELS[k] ?? tag[1], chorus: k === "chorus", lines: [] };
      out.push(cur);
    } else if (line) {
      if (!cur) out.push((cur = { label: "", chorus: false, lines: [] }));
      cur.lines.push(line);
    }
  }
  const seen = new Set<string>();
  return out
    .filter((x) => x.lines.length)
    .map((x) => {
      if (!x.chorus) return x;
      const key = x.lines.join("\n");
      if (seen.has(key)) return { ...x, repeat: true, lines: [] };
      seen.add(key);
      return x;
    });
}

/** Splits sections into two columns of about equal height, keeping their order. */
function columns(sections: Section[]): [Section[], Section[]] {
  const h = (x: Section) => (x.repeat ? 1.6 : x.lines.length + 1.6);
  const total = sections.reduce((a, x) => a + h(x), 0);
  let acc = 0;
  let cut = sections.length;
  for (let i = 0; i < sections.length; i++) {
    if (acc + h(sections[i]) / 2 > total / 2) {
      cut = i;
      break;
    }
    acc += h(sections[i]);
  }
  return [sections.slice(0, cut), sections.slice(cut)];
}

/** The song's lyrics as sung: the preview chorus plus the ending for this package (short one for Mini). */
export function songLyrics(row: OrderRow) {
  const g = row.gen;
  if (!g?.preview_lyrics) return "";
  const mini = packageOfRow(row)?.id === "mini";
  return `${g.preview_lyrics}\n\n${mini ? g.mini_rest_lyrics || g.rest_lyrics : g.rest_lyrics ?? ""}`;
}

function Col({ items }: { items: Section[] }) {
  return (
    <View style={s.col}>
      {items.map((x, i) => (
        <View key={i} style={s.section} wrap={false}>
          {x.label ? <Text style={s.label}>{x.label}</Text> : null}
          {x.repeat ? (
            <Text style={s.repeat}>(ponavlja se refren)</Text>
          ) : (
            x.lines.map((l, j) => (
              <Text key={j} style={x.chorus ? s.chorus : s.lyric}>
                {l}
              </Text>
            ))
          )}
        </View>
      ))}
    </View>
  );
}

export async function lyricsPdf(row: OrderRow): Promise<Buffer> {
  registerFonts();
  const sections = parseLyrics(songLyrics(row));
  const [left, right] = columns(sections);
  const title = row.gen?.title?.trim() || `Pjesma ${forWhomRow(row)}`;
  const kicker = [row.occasion, row.recipient_name].filter(Boolean).join("  ·  ");
  const year = new Date().getFullYear();

  return renderToBuffer(
    <Document title={title} author={siteConfig.brandName} subject={`Pjesma ${forWhomRow(row)}`} language="hr">
      <Page size="A4" style={s.page}>
        <View style={s.frame} fixed />
        <Text style={s.brand}>{siteConfig.brandName.toUpperCase()}</Text>
        <Text style={s.kicker}>{kicker}</Text>
        <Text style={s.title}>{title}</Text>
        <Text style={s.forLine}>Originalna pjesma, napisana samo za ovu priliku</Text>
        <View style={s.rule} />
        <View style={s.cols}>
          <Col items={left} />
          <Col items={right} />
        </View>
        <View style={s.footer}>
          <Text>{siteConfig.brandName}, {year}.</Text>
          <Text>{siteConfig.siteUrl.replace(/^https?:\/\/(www\.)?/, "")}</Text>
        </View>
      </Page>
    </Document>,
  );
}
