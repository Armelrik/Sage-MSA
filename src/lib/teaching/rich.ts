import { parseRef } from "@/lib/bible/refs";
import type { VerseRef } from "@/lib/types";

// Texte d'une fiche découpé pour l'application : paragraphes / listes, références reconnues.
export type Segment = { text: string; ref?: VerseRef };
export type Block = { type: "p" | "ul"; lines: Segment[][] };

const REF = /((?:[1-3]\s)?[A-ZÉÈÊÂÔ][a-zàâçéèêëîïôûùüœ]+(?:\sdes\scantiques)?)\s(\d{1,3})(?:[:.](\d{1,3})(?:[-–]\d{1,3})?)?/g;

export function segments(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(REF)) {
    const ref = parseRef(m[0]);
    if (!ref) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], ref });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

export function rich(text: string): Block[] {
  return text.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b) => {
    const lines = b.split("\n");
    const list = lines.every((l) => /^\s*[-•*]\s+/.test(l));
    return { type: list ? "ul" : "p", lines: lines.map((l) => segments(list ? l.replace(/^\s*[-•*]\s+/, "") : l)) };
  });
}
