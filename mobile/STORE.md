# Sage MSA — fiches App Store et Google Play

## Identité
- Nom : **Sage MSA** — sous-titre : *Témoignages, Bible et prédications*
- Identifiant : `org.msa.sage` (iOS et Android). À vérifier à la création dans App Store Connect : il doit être libre.
- Catégorie : Style de vie (Apple) / Style de vie (Google). Catégorie secondaire : Livres et références.
- Classification : 4+ / PEGI 3 (pas de contenu sensible ; témoignages modérés par le comité avant publication).
- Langue : français.
- Politique de confidentialité : https://sage-msa.vercel.app/confidentialite
- URL d'assistance : https://sage-msa.vercel.app (à remplacer par une page ou une adresse de contact MSA).

## Description courte (Google, 80 caractères)
Témoignages, Bible, prédications et vie des églises MSA, au même endroit.

## Description
Sage MSA est l'application de la Maison de Sagesse et d'Adoration.

• Témoignages : lisez ce que Dieu fait dans la vie des membres du réseau, vérifiés par le comité MSA, et partagez le vôtre (photos, documents, versets, lien de la prédication).
• Bible : Louis Segond, Martin, Darby et King James Française ; recherche ; témoignages et prédications liés à chaque chapitre.
• Vidéos et audio : prédications, services prophétiques, enseignements ; écoute des prédications écran verrouillé.
• Prière : partagez vos sujets de prière et priez pour les membres — « Je prie pour toi ».
• Programmes : inscrivez-vous (« Je participe ») et recevez un rappel la veille et une heure avant.
• Dons et offrandes : accès direct à la plateforme de dons de la MSA.
• Bibliothèque Sophos : les livres du Pasteur Jacques Amessan.
• Méditation du jour : passage, observation, interprétation, application, prière.
• Programmes, News MSA et BDM Magazine.
• Mon temps : suivez votre temps d'utilisation, fixez-vous un objectif quotidien, des pauses et une heure de coucher.
• Notifications selon vos préférences et votre église.

## Mots-clés (Apple, 100 caractères)
MSA,témoignage,Bible,prédication,église,méditation,Amessan,Sophos,prière,Abidjan

## Confidentialité (App Store « Données collectées » / Google « Sécurité des données »)
| Donnée | Collectée | Liée au compte | Usage |
|---|---|---|---|
| Nom, e-mail | Oui | Oui | Fonctionnement de l'app (compte) |
| Contenu utilisateur (témoignages, photos, documents) | Oui | Oui | Fonctionnement de l'app |
| Identifiant d'appareil (jeton de notification) | Oui, si les notifications sont activées | Oui | Notifications |
| Temps d'utilisation, journal de méditation | Non (restent sur le téléphone) | — | — |
| Données de localisation, contacts, publicité, pistage | Non | — | — |

Chiffrement en transit : oui (HTTPS). Suppression du compte : dans l'application (Mon espace → Supprimer mon compte) et sur le site.

## Notes pour la revue Apple / Google
- Contenus des membres (sujets de prière) : visibles uniquement des membres connectés, bouton « Signaler » sur chaque sujet, masquage automatique après 3 signalements, modération par le comité MSA, suppression par l'auteur (règle 1.2 de l'App Store).
- Dons : aucun paiement dans l'application ; le bouton ouvre la plateforme de dons de la MSA dans Safari / le navigateur (règle 3.2.2).
- Audio en arrière-plan : lecture des prédications écran verrouillé (`UIBackgroundModes: audio`).
- Compte de test : fournir l'e-mail et le mot de passe d'un compte contributeur (par exemple test@msa.com) dans le champ prévu, **pas dans ce dépôt**.
- Les témoignages soumis passent par le comité avant publication (modération humaine).
- Le contenu (vidéos YouTube, livres) appartient au ministère MSA.

## Visuels (prêts dans `store/`)
| Dossier | Format | Usage |
|---|---|---|
| `store/iphone-6.9/` | 1320 × 2868 | App Store, iPhone 6,9" (obligatoire) |
| `store/iphone-6.5/` | 1284 × 2778 | App Store, iPhone 6,5" |
| `store/ipad-13/` | 2064 × 2752 | App Store, iPad 13" (obligatoire tant que `supportsTablet` est activé) |
| `store/android/` | 1080 × 1920 | Google Play, téléphone |
| `store/google-play-banniere-1024x500.png` | 1024 × 500 | Google Play, bannière |

Six écrans dans l'ordre : Accueil, Témoignages, Bible, Vidéos, Méditation du jour, Mon temps.
Ils sont pris sur les données de production : **à refaire une fois les témoignages fictifs remplacés**
par de vrais témoignages validés (Apple refuse les captures qui ne reflètent pas l'app réelle).
L'icône 1024 × 1024 est dans `assets/images/icon.png`.
