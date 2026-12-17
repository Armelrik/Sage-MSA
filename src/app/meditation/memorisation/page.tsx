import { verseOfDay } from "@/lib/daily";
import { Memorization } from "@/components/meditation/Memorization";
import { getPassageText } from "@/lib/data";
import { formatRef, refHref } from "@/lib/bible/refs";

export const metadata = { title: "Mémorisation" };

export default async function MemorizationPage() {
  const v = verseOfDay();
  const text = (await getPassageText("lsg", v)) ?? "";
  return (
    <div className="container-page max-w-4xl py-8">
      <h1 className="section-title">Mémorisation</h1>
      <p className="mt-1 text-slate-600">Apprenez, révisez et testez vos versets. La répétition espacée vous les représente au bon moment.</p>
      <Memorization verseOfDay={{ ref: formatRef(v), text, href: refHref(v) }} />
    </div>
  );
}
