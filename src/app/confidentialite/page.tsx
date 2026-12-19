export const metadata = { title: "Confidentialité et consentements" };

export default function PrivacyPage() {
  return (
    <article className="container-page max-w-3xl space-y-4 py-10 leading-7">
      <h1 className="section-title">Confidentialité et consentements</h1>
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Projet de politique à faire valider par le responsable du traitement de MSA avant mise en production.</p>
      <h2 className="text-lg font-semibold">Données collectées</h2>
      <p>Compte : nom, e-mail, église de rattachement. Témoignage : récit, coordonnées, médias fournis, consentements. Méditations, notes, favoris et progression : privés par défaut, jamais visibles par d&apos;autres utilisateurs.</p>
      <h2 className="text-lg font-semibold">Témoignages</h2>
      <p>Aucun témoignage n&apos;est publié sans votre autorisation explicite et sans validation du comité MSA. Vous pouvez choisir une publication anonyme. Les photos et documents joints sont conservés de façon privée dans la base de données de Sage MSA (hébergée dans l&apos;Union européenne) ; seuls vous et le comité y avez accès. Une photo n&apos;est publiée qu&apos;avec votre accord ; les justificatifs (notamment médicaux) ne sont jamais publics. Une validation éditoriale ne constitue pas une certification médicale.</p>
      <h2 className="text-lg font-semibold">Vos droits</h2>
      <p>Vous pouvez demander l&apos;accès, la rectification, le retrait d&apos;un témoignage ou l&apos;effacement de vos données, selon les obligations applicables (RGPD). Chaque consentement est horodaté et peut être retiré.</p>
      <h2 className="text-lg font-semibold">Mineurs</h2>
      <p>Le témoignage d&apos;un mineur ou l&apos;image d&apos;un mineur nécessite l&apos;autorisation de son représentant légal.</p>
      <h2 className="text-lg font-semibold">Mesure d&apos;audience</h2>
      <p>Les consultations et partages sont comptés de façon anonyme et agrégée (sans adresse IP ni compte), sans pistage publicitaire.</p>
    </article>
  );
}
