import Link from "next/link";
import { HandHeart } from "lucide-react";
import { getSession } from "@/lib/auth";
import { listPrayers, type PrayerFilter } from "@/lib/community";
import { PRAYER_CATEGORY_LABELS } from "@/lib/labels";
import { PrayerCard } from "@/components/PrayerCard";
import { PrayerForm } from "@/components/PrayerForm";

export const metadata = { title: "Sujets de prière", description: "Portez les sujets de prière des membres du réseau MSA : « Je prie pour toi »." };
export const dynamic = "force-dynamic";

const SCOPES = [["tous", "Tous les sujets"], ["exauces", "Prières exaucées"], ["miens", "Mes sujets"]] as const;

export default async function PrayerPage({ searchParams }: { searchParams: Promise<{ scope?: string; categorie?: string }> }) {
  const { scope = "tous", categorie } = await searchParams;
  const session = await getSession();
  const hero = (
    <section className="bg-gradient-to-br from-msa-deep to-msa-blue py-10 text-white">
      <div className="container-page">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-msa-gold"><HandHeart className="h-4 w-4" /> Prière</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Portons-nous les uns les autres</h1>
        <p className="mt-2 max-w-2xl text-white/85">« Priez les uns pour les autres, afin que vous soyez guéris. La prière agissante du juste a une grande efficacité. » — Jacques 5:16</p>
      </div>
    </section>
  );
  if (!session || session.demo) {
    return (
      <>
        {hero}
        <div className="container-page max-w-xl py-12 text-center">
          <p className="text-slate-700">Les sujets de prière sont partagés entre membres du réseau. Connectez-vous pour les lire, prier avec eux et partager les vôtres.</p>
          <Link href="/connexion?next=/priere" className="btn btn-primary mt-5">Se connecter</Link>
        </div>
      </>
    );
  }
  const s = (SCOPES.some(([k]) => k === scope) ? scope : "tous") as PrayerFilter["scope"];
  const prayers = await listPrayers(session, { scope: s, category: categorie });
  const href = (q: Record<string, string | undefined>) => `/priere?${new URLSearchParams(Object.entries({ scope: s, categorie, ...q }).filter(([, v]) => v) as [string, string][])}`;
  return (
    <>
      {hero}
      <div className="container-page grid gap-8 py-8 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="flex flex-wrap gap-2">
            {SCOPES.map(([k, l]) => <Link key={k} href={href({ scope: k })} className={`chip ${s === k ? "chip-on" : "chip-off"}`}>{l}</Link>)}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <Link href={href({ categorie: undefined })} className={`chip ${!categorie ? "chip-on" : "chip-off"}`}>Toutes</Link>
            {Object.entries(PRAYER_CATEGORY_LABELS).map(([v, l]) => <Link key={v} href={href({ categorie: v })} className={`chip ${categorie === v ? "chip-on" : "chip-off"}`}>{l}</Link>)}
          </div>
          <div className="mt-6 space-y-4">
            {prayers.length === 0 ? <p className="card p-8 text-center text-slate-500">{s === "miens" ? "Vous n'avez pas encore partagé de sujet." : "Aucun sujet pour l'instant. Soyez le premier à partager le vôtre."}</p>
              : prayers.map((p) => <PrayerCard key={p.id} p={p} />)}
          </div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <PrayerForm />
          <p className="px-1 text-xs text-slate-500">Quand quelqu&apos;un prie pour votre sujet, vous recevez une notification (au plus une par jour). Un sujet inapproprié peut être signalé : après 3 signalements, il est masqué et examiné par le comité.</p>
        </aside>
      </div>
    </>
  );
}
