import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-6xl font-bold text-msa-blue">404</p>
      <p className="mt-4 text-lg">Cette page est introuvable.</p>
      <Link href="/" className="btn btn-primary mt-6">Retour à l&apos;accueil</Link>
    </div>
  );
}
