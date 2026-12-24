import { ExternalLink, Heart } from "lucide-react";
import { getDonationSettings } from "@/lib/community";

export const metadata = { title: "Dons et offrandes", description: "Soutenir l'œuvre de la Maison de Sagesse et d'Adoration." };
export const revalidate = 300;

export default async function DonationsPage() {
  const d = await getDonationSettings();
  const lines = d.details.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <>
      <section className="bg-gradient-to-br from-msa-deep to-msa-blue py-12 text-white">
        <div className="container-page max-w-3xl text-center">
          <Heart className="mx-auto h-10 w-10 text-msa-gold" />
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{d.title}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-white/85">{d.message}</p>
        </div>
      </section>
      <div className="container-page max-w-2xl py-10 text-center">
        <blockquote className="font-serif text-lg italic text-slate-700">
          « Que chacun donne comme il l&apos;a résolu en son cœur, sans tristesse ni contrainte ; car Dieu aime celui qui donne avec joie. »
          <span className="mt-1 block text-sm not-italic text-slate-500">2 Corinthiens 9:7</span>
        </blockquote>
        {d.url ? (
          <a href={d.url} target="_blank" rel="noopener noreferrer" className="btn btn-gold mt-8 px-8 py-3 text-base">
            <Heart className="h-5 w-5" /> Faire un don sur la plateforme MSA <ExternalLink className="h-4 w-4" />
          </a>
        ) : (
          <p className="card mt-8 p-6 text-slate-600">La plateforme de dons en ligne sera bientôt accessible ici.</p>
        )}
        {d.url && <p className="mt-3 text-xs text-slate-500">Vous quittez Sage MSA : le paiement (Mobile Money, carte) se fait sur la plateforme sécurisée de la MSA.</p>}
        {lines.length > 0 && (
          <div className="card mt-8 p-6 text-left">
            <h2 className="font-semibold text-msa-deep">Autres moyens de donner</h2>
            <ul className="mt-3 space-y-1.5 text-slate-700">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
          </div>
        )}
      </div>
    </>
  );
}
