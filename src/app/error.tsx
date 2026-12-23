"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="container-page max-w-xl py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-msa-gold">Sage MSA</p>
      <h1 className="mt-2 text-3xl font-bold text-msa-deep">Un problème est survenu</h1>
      <p className="mt-3 text-slate-600">La page n&apos;a pas pu s&apos;afficher. Réessayez dans un instant ; si le problème persiste, prévenez l&apos;équipe MSA.</p>
      {error.digest && <p className="mt-2 text-xs text-slate-400">Référence : {error.digest}</p>}
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="btn btn-primary">Réessayer</button>
        <Link href="/" className="btn btn-ghost">Retour à l&apos;accueil</Link>
      </div>
    </div>
  );
}
