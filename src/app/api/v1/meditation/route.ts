import { getPassageText } from "@/lib/data";
import { meditationOfDay, todayIso, verseOfDay } from "@/lib/daily";
import { formatRef } from "@/lib/bible/refs";
import { ok } from "@/lib/api";

/** Verset et passage de méditation du jour (même rotation que le site). */
export async function GET() {
  const med = meditationOfDay();
  const vod = verseOfDay();
  const [medText, vodText] = await Promise.all([getPassageText("lsg", med), getPassageText("lsg", vod)]);
  return ok({
    date: todayIso(),
    meditation: { ref: formatRef(med), refObj: med, text: medText },
    verseOfDay: { ref: formatRef(vod), refObj: vod, text: vodText },
    steps: [
      { key: "observation", label: "Observation", hint: "Que dit le texte ? Qui parle, à qui, dans quel contexte ?" },
      { key: "interpretation", label: "Interprétation", hint: "Que révèle-t-il de Dieu et de son action ?" },
      { key: "application", label: "Application", hint: "Qu'est-ce que je change ou décide aujourd'hui ?" },
      { key: "priere", label: "Prière", hint: "Je réponds à Dieu avec mes mots." },
    ],
  }, { cache: 600 });
}
