import Link from "next/link";
import { Bell, BookMarked, BookOpen, CalendarClock, CalendarDays, HandHeart, HeartHandshake, Library, MessageSquareQuote, Newspaper, Radio, ThumbsUp, PlayCircle, Settings, ShieldCheck } from "lucide-react";
import { getNotifications } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { FilterChips } from "@/components/FilterChips";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { hasDatabase } from "@/lib/db";
import { relativeTime } from "@/lib/format";
import type { NotificationKind } from "@/lib/types";

export const metadata = { title: "Notifications" };

const ICONS: Partial<Record<NotificationKind, [React.ComponentType<{ className?: string }>, string]>> = {
  temoignage: [HeartHandshake, "bg-violet-100 text-violet-700"], extrait: [PlayCircle, "bg-sky-100 text-sky-700"], news: [Newspaper, "bg-blue-100 text-blue-700"],
  programme: [CalendarDays, "bg-amber-100 text-amber-700"], bdm: [BookMarked, "bg-rose-100 text-rose-700"], plan_lecture: [BookOpen, "bg-emerald-100 text-emerald-700"],
  meditation: [BookOpen, "bg-emerald-100 text-emerald-700"], memorisation: [BookOpen, "bg-emerald-100 text-emerald-700"], moderation: [ShieldCheck, "bg-slate-100 text-slate-700"],
  sophos: [Library, "bg-indigo-100 text-indigo-700"], priere: [HandHeart, "bg-amber-100 text-amber-800"], direct: [Radio, "bg-red-100 text-red-700"], lecon: [MessageSquareQuote, "bg-violet-100 text-violet-700"], lecon_vote: [ThumbsUp, "bg-amber-100 text-amber-800"], rappel_programme: [CalendarClock, "bg-amber-100 text-amber-700"],
};
const FALLBACK: [React.ComponentType<{ className?: string }>, string] = [Bell, "bg-slate-100 text-slate-700"];

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const session = await getSession();
  const all = await getNotifications(session);
  const list = all.filter((n) => !type || n.kind === type);
  const today = list.filter((n) => Date.now() - new Date(n.createdAt).getTime() < 86_400_000);
  const older = list.filter((n) => !today.includes(n));
  const Item = ({ n }: { n: (typeof all)[number] }) => {
    const [Icon, cls] = ICONS[n.kind] ?? FALLBACK;
    return (
      <li>
        <Link href={n.href} className={`flex items-start gap-4 rounded-xl p-3 hover:bg-msa-mist ${n.read ? "" : "bg-blue-50/60"}`}>
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${cls}`}><Icon className="h-5 w-5" /></span>
          <span className="flex-1"><span className="block font-semibold text-msa-deep">{n.title}</span><span className="block text-sm text-slate-600">{n.body}</span><span className="text-xs text-slate-400">{relativeTime(n.createdAt)}</span></span>
        </Link>
      </li>
    );
  };
  return (
    <div className="container-page max-w-3xl py-8">
      <MarkNotificationsRead enabled={Boolean(session && !session.demo && hasDatabase() && all.some((n) => !n.read))} />
      <div className="flex items-center justify-between"><h1 className="section-title">Notifications</h1><Link href="/mon-espace#preferences" aria-label="Préférences"><Settings className="h-5 w-5 text-slate-500" /></Link></div>
      <div className="mt-4"><FilterChips param="type" all="Toutes" current={type} options={[{ value: "direct", label: "Direct" }, { value: "temoignage", label: "Témoignages" }, { value: "news", label: "News" }, { value: "programme", label: "Programmes" }, { value: "extrait", label: "Extraits" }, { value: "priere", label: "Prière" }, { value: "lecon", label: "Leçons du culte" }, { value: "rappel_programme", label: "Rappels" }, { value: "bdm", label: "BTB Mag" }]} /></div>
      {today.length > 0 && <><h2 className="mb-2 mt-6 font-semibold">Aujourd&apos;hui</h2><ul className="card divide-y divide-slate-100 p-2">{today.map((n) => <Item key={n.id} n={n} />)}</ul></>}
      {older.length > 0 && <><h2 className="mb-2 mt-6 font-semibold">Plus tôt</h2><ul className="card divide-y divide-slate-100 p-2">{older.map((n) => <Item key={n.id} n={n} />)}</ul></>}
      {!list.length && <p className="mt-8 text-center text-slate-500">{session ? "Aucune notification." : "Connectez-vous pour recevoir vos notifications."}</p>}
    </div>
  );
}
