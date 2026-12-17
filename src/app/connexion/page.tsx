import { getChurches } from "@/lib/data";
import { hasDatabase } from "@/lib/db";
import { DEMO_ACCOUNTS } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/permissions";
import { AuthForms } from "./AuthForms";
import { demoLoginAction } from "./actions";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/mon-espace" } = await searchParams;
  const churches = await getChurches();
  return (
    <div className="container-page max-w-4xl py-10">
      <h1 className="section-title">Mon espace Sage MSA</h1>
      <p className="mt-1 text-slate-600">La consultation est libre, sans compte. Un compte permet de soumettre un témoignage et de synchroniser votre espace personnel.</p>
      <AuthForms next={next} churches={churches.map((c) => ({ id: c.id, name: c.name }))} />
      {!hasDatabase() && (
        <section className="card mt-8 p-6">
          <h2 className="font-semibold text-msa-deep">Comptes de démonstration</h2>
          <p className="mt-1 text-sm text-slate-600">Aucune base Neon n&apos;est configurée. Essayez la plateforme avec chaque rôle :</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <form key={a.role} action={demoLoginAction}>
                <input type="hidden" name="role" value={a.role} />
                <input type="hidden" name="next" value={a.role === "contributeur" ? next : "/admin"} />
                <button className="btn btn-ghost">{ROLE_LABELS[a.role]}</button>
              </form>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
