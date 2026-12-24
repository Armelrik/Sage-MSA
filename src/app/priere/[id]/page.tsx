import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getPrayer } from "@/lib/community";
import { PrayerCard } from "@/components/PrayerCard";

export const metadata = { title: "Sujet de prière" };
export const dynamic = "force-dynamic";

export default async function PrayerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.demo) redirect(`/connexion?next=/priere/${id}`);
  const p = await getPrayer(session, id);
  if (!p) notFound();
  return (
    <div className="container-page max-w-2xl py-8">
      <Link href="/priere" className="text-sm text-msa-sky">← Tous les sujets de prière</Link>
      <div className="mt-4"><PrayerCard p={p} link={false} /></div>
    </div>
  );
}
