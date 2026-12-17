import { Suspense } from "react";
import { Journal } from "@/components/meditation/Journal";

export const metadata = { title: "Mon journal spirituel" };

export default function JournalPage() {
  return (
    <div className="container-page py-8">
      <h1 className="section-title">Mon journal spirituel</h1>
      <p className="mt-1 text-slate-600">Méthode SOAP (Écriture, Observation, Application, Prière) ou rédaction libre. Enregistrement automatique.</p>
      <Suspense><Journal /></Suspense>
    </div>
  );
}
