import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { NEWS_CATEGORIES } from "@/lib/data";
import { NewsEditor } from "./NewsEditor";

export const metadata = { title: "News MSA — rédaction", robots: { index: false } };

export default async function NewsAdminPage() {
  const session = await getSession();
  if (!session) redirect("/connexion?next=/admin/news");
  if (!can(session.roles, "news.write")) return <p className="container-page py-16 text-center">Réservé à l&apos;équipe éditoriale centrale MSA. Les églises locales transmettent leurs informations à l&apos;équipe centrale.</p>;
  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="section-title">Rédiger une actualité</h1>
      <NewsEditor categories={NEWS_CATEGORIES} />
    </div>
  );
}
