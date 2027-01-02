export const metadata = { title: "Confidentialité et consentements" };

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function PrivacyPage() {
  return (
    <article className="container-page max-w-3xl space-y-4 py-10 leading-7">
      <h1 className="section-title">Confidentialité et consentements</h1>
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Projet de politique à faire valider par le responsable du traitement de MSA avant mise en production.</p>
      <p>Cette politique s&apos;applique au site Sage MSA et aux applications Sage MSA pour Android et iOS, publiés par la Maison de Sagesse et d&apos;Adoration (MSA).</p>

      <h2 className="text-lg font-semibold">Données collectées</h2>
      <p>Compte : nom, e-mail, mot de passe (stocké chiffré, jamais lisible), église de rattachement. Témoignage : récit, coordonnées, médias fournis, consentements. Méditations, notes, favoris et progression : privés par défaut, jamais visibles par d&apos;autres utilisateurs.</p>

      <h2 className="text-lg font-semibold">Témoignages</h2>
      <p>Aucun témoignage n&apos;est publié sans votre autorisation explicite et sans validation du comité MSA. Vous pouvez choisir une publication anonyme. Les photos et documents joints sont conservés de façon privée dans la base de données de Sage MSA (hébergée dans l&apos;Union européenne) ; seuls vous et le comité y avez accès. Une photo n&apos;est publiée qu&apos;avec votre accord ; les justificatifs (notamment médicaux) ne sont jamais publics. Une validation éditoriale ne constitue pas une certification médicale.</p>

      <h2 className="text-lg font-semibold">Sujets de prière</h2>
      <p>Un sujet de prière est visible uniquement par les membres connectés, sous votre nom ou « Anonyme » si vous le choisissez. Le nombre de personnes qui prient est affiché ; leur identité ne l&apos;est jamais. Vous pouvez supprimer un sujet à tout moment. Un sujet signalé par trois membres est masqué et examiné par le comité MSA.</p>
      <h2 className="text-lg font-semibold">Leçons du culte</h2>
      <p>Votre réponse à la question de la semaine est publiée sous votre nom d&apos;affichage et votre église. Le nombre de votes est affiché ; l&apos;identité des votants ne l&apos;est jamais. Le classement des points n&apos;est visible que par les membres connectés, et vous pouvez choisir de ne pas y apparaître (vos points comptent quand même pour votre église). Une réponse signalée par trois membres est masquée et examinée par le comité MSA.</p>

      <h2 className="text-lg font-semibold">Inscriptions aux programmes</h2>
      <p>Quand vous vous inscrivez à un programme, votre nom, votre e-mail, le nombre de places et, si vous le donnez, votre téléphone sont transmis à l&apos;équipe qui organise les programmes, uniquement pour l&apos;accueil et l&apos;organisation. Vous pouvez annuler votre inscription à tout moment.</p>

      <h2 className="text-lg font-semibold">Dons</h2>
      <p>Sage MSA ne collecte aucun paiement : le bouton « Faire un don » ouvre la plateforme de dons de la MSA, qui a ses propres conditions.</p>

      <h2 className="text-lg font-semibold">Application mobile</h2>
      <p>La connexion est conservée dans l&apos;espace sécurisé du téléphone (trousseau iOS, Keystore Android). Si vous activez les notifications push, un identifiant technique de l&apos;appareil est enregistré pour votre compte et transmis au service de notifications d&apos;Expo, puis d&apos;Apple ou de Google, uniquement pour vous envoyer les notifications que vous avez choisies. La déconnexion le retire.</p>
      <p>Le suivi du temps d&apos;utilisation (« Mon temps »), le journal de méditation et le brouillon d&apos;un témoignage restent uniquement sur votre téléphone : ils ne sont envoyés ni à MSA ni à un tiers. Les photos et documents ne sont lus que lorsque vous les choisissez pour un témoignage ; l&apos;appareil photo n&apos;est utilisé qu&apos;à votre demande.</p>

      <h2 className="text-lg font-semibold">Hébergement et sous-traitants</h2>
      <p>Site et API : Vercel (serveurs à Francfort). Base de données et fichiers : Neon (Union européenne). Notifications : Expo, Apple Push Notification service, Firebase Cloud Messaging et, sur le site, le service de notifications de votre navigateur. Aucune donnée n&apos;est vendue ni utilisée à des fins publicitaires.</p>

      <h2 className="text-lg font-semibold">Durées de conservation</h2>
      <p>Les données de votre compte sont conservées tant que le compte existe. Les fichiers envoyés mais jamais joints à un témoignage sont effacés après 7 jours. Les traces de tentatives de connexion échouées (anonymisées) sont effacées après 24 heures.</p>

      <h2 className="text-lg font-semibold">Supprimer votre compte</h2>
      <p>Vous pouvez supprimer votre compte à tout moment depuis <strong>Mon espace</strong>, sur le site ou dans l&apos;application. La suppression efface votre compte, vos préférences, vos notes, vos notifications, vos témoignages non publiés et vos fichiers privés. Les témoignages déjà publiés avec votre accord restent en ligne sous le nom choisi à la publication, sans vos coordonnées ; vous pouvez demander leur retrait au comité.</p>

      <h2 className="text-lg font-semibold">Vos droits</h2>
      <p>Vous pouvez demander l&apos;accès, la rectification, le retrait d&apos;un témoignage ou l&apos;effacement de vos données, selon les obligations applicables (RGPD et lois ivoiriennes sur la protection des données). Chaque consentement est horodaté et peut être retiré.
        {CONTACT ? <> Contact : <a className="text-msa-sky underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</> : " Adressez votre demande à l'équipe MSA de votre église."}</p>

      <h2 className="text-lg font-semibold">Mineurs</h2>
      <p>Le témoignage d&apos;un mineur ou l&apos;image d&apos;un mineur nécessite l&apos;autorisation de son représentant légal.</p>

      <h2 className="text-lg font-semibold">Mesure d&apos;audience et sécurité</h2>
      <p>Les consultations et partages sont comptés de façon anonyme et agrégée (sans adresse IP ni compte), sans pistage publicitaire. Pour mesurer la fréquentation, votre navigateur ou l&apos;application tire chaque jour un identifiant au hasard : il permet de compter les visiteurs de la journée, ne contient aucune information sur vous et n&apos;est jamais relié à votre compte ; ces données sont conservées 13 mois. Lorsque vous vous connectez à votre compte, la date et le canal (site ou application) sont enregistrés, visibles uniquement des gestionnaires des comptes et conservés 13 mois. Les tentatives de connexion répétées sont temporairement bloquées pour protéger les comptes.</p>
    </article>
  );
}
