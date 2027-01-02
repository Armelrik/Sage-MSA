# Sage MSA

Plateforme numérique de la **Maison de Sagesse et d'Adoration** — La Parole • L'édification • Les témoignages • Les actualités.

Next.js 15 (App Router, TypeScript, Tailwind) · PostgreSQL **Neon** · déploiement **Vercel** · PWA.

## Modules (MVP, phase 1 + base de la phase 2)

| Module | Routes |
|---|---|
| Accueil (bannière, accès rapides, témoignages, extraits, actualités, programmes, verset du jour, plan de lecture) | `/` |
| Témoignages : bibliothèque, filtres, fiche reliée au programme / extrait / versets, soumission en 7 étapes | `/temoignages`, `/temoignages/[slug]`, `/temoignages/soumettre` |
| Extraits : vidéos intégrales et extraits minutés (YouTube `start`/`end`, Facebook) | `/extraits`, `/extraits/[slug]` |
| Bible : 66 livres, traductions, comparaison, menu contextuel (souligner, copier, partager, favori, note, méditer, mémoriser), témoignages et extraits associés | `/bible`, `/bible/[livre]/[chapitre]`, `/bible/recherche` |
| Méditation : journal SOAP / libre, mémorisation (masquage, test, répétition espacée), plans de lecture, favoris | `/meditation/*` |
| News MSA, BDM Magazine, programmes, intervenants, églises | `/news`, `/bdm`, `/programmes`, `/intervenants/[slug]`, `/eglises` |
| Notifications, recherche globale, Mon espace, connexion | `/notifications`, `/recherche`, `/mon-espace`, `/connexion` |
| Back-office : tableau de bord, modération des témoignages, rédaction des News | `/admin`, `/admin/temoignages`, `/admin/news` |

Sans `DATABASE_URL`, le site tourne sur des **données de démonstration** (affiches officielles fournies, témoignages fictifs clairement signalés) et propose des comptes de démonstration par rôle sur `/connexion`.

## Base de données Neon

- `db/migrations/0001_schema.sql` — modèle de données complet (UUID, `created_at`/`updated_at`, référentiel biblique canonique indépendant des traductions).
- `db/migrations/0002_security_workflow.sql` — rôles et permissions, **RLS** (rôle `sage_app` + `app.user_id`), machine à états des témoignages appliquée en base et historisée, notifications déclenchées par les événements métier sans doublons, protection des justificatifs médicaux.
- `db/tests/security_workflow.sql` — 182 contrôles (églises locales, direct, leçons du culte, connexions, témoignage à la une, bibliothèque, gouvernance, confidentialité, notifications, fichiers, comptes, appareils mobiles).

```bash
cp .env.example .env.local     # renseigner DATABASE_URL (Neon) et AUTH_SECRET
npm install
npm run db:migrate             # applique les migrations
npm run db:seed                # référentiel + contenus de démonstration (--ref : référentiel seul)
npm run db:admin -- comite@msa.org "Comité MSA" comite   # crée un compte du comité
npm run bible:import -- lsg    # Louis Segond 1910 intégrale (domaine public) via api.getbible.net
npm run dev
```

Rôles : `super_admin` (technique, sans droit éditorial), `comite` (seul à valider/publier les témoignages), `media` (programmes, vidéos, extraits), `editorial` (seul à publier les News ; niveaux rédacteur / éditeur / responsable), `contributeur`.

## Phase 2 — édification personnelle

- **Synchronisation du compte** : notes, surlignages, favoris, méditations, mémorisation, plans et historique
  sont enregistrés dans Neon (`/api/personal`) et fusionnés avec les données locales à la connexion.
- **Plans personnalisés** : « Créer mon propre plan » (livres + chapitres par jour).
- **Notifications** : compteur de non-lues, préférences par type et par canal (app, push, e-mail) en base,
  restriction à une église pour témoignages et programmes.
- **Push** : Web Push (VAPID) via `public/sw.js` ; **e-mail** via Brevo si `BREVO_API_KEY` et `EMAIL_FROM` sont définis.
- **Rappels** : Vercel Cron quotidien (`vercel.json`) → `/api/cron/deliver` crée les rappels du jour
  (méditation, mémorisation, plans) et envoie push/e-mails ; envoi immédiat après chaque publication.

## Phase 3 — administration et fichiers

Back-office `/admin` (onglets filtrés selon le rôle) :

| Section | Rôle | Contenu |
|---|---|---|
| Vidéos `/admin/extraits` | média | lien YouTube/Facebook, vidéo intégrale ou extrait (début/fin), couverture, versets, témoignages liés, publication |
| Programmes, Églises, Intervenants | média | création/modification/suppression, affiche/logo/photo, programme « à la une » |
| BDM Magazine `/admin/bdm` | éditorial | éditions avec couverture et PDF hébergé ou lien externe |
| Comptes `/admin/utilisateurs` | super admin | rôles, niveau éditorial, suspension, mot de passe provisoire, historique |
| Statistiques `/admin/statistiques` | tableau de bord | témoignages, audience (consultations anonymes), communauté, notifications |

- **Stockage des fichiers dans Neon** (`media_assets.data`, bytea), servis par `/api/media/<id>`.
  4 Mo par fichier (les photos sont réduites à 2000 px dans le navigateur) ; JPEG, PNG, WebP, PDF vérifiés
  d'après leur contenu. Fichiers publics mis en cache un an ; pièces jointes privées en `no-store`.
- **Pièces jointes des témoignages** : jusqu'à 6 photos ou PDF, privées (auteur + comité). Un justificatif médical
  n'est visible que du comité et ne peut jamais être publié ; le comité peut publier une photo si l'auteur a donné
  son accord pour les médias. Les fichiers jamais joints sont supprimés par le cron après 7 jours.
- **Sessions** : rôles et suspension vérifiés en base à chaque requête ; réinitialiser ou changer un mot de passe
  ferme les autres sessions. Il reste toujours au moins un super administrateur actif (contrainte en base).

## Bibliothèque Sophos

Les livres du Pasteur Jacques Amessan : `/bibliotheque` (catalogue filtrable par thème) et
`/bibliotheque/{livre}` (présentation, extrait, lecture en ligne ou PDF, lien d'achat, partage).
Gestion dans **Administration → Sophos** par l'équipe éditoriale (permission `library.manage`,
migration `0007`). Un livre publié est annoncé aux abonnés (type de notification `sophos`).
Le catalogue est vide au départ : aucun titre n'est inventé.

## Application mobile (Android et iOS)

Le dossier `mobile/` contient l'application Expo (voir `mobile/README.md`). Elle utilise l'API
JSON `/api/v1` du site, authentifiée par jeton (`Authorization: Bearer`, même session signée que
le cookie, mêmes contrôles de compte suspendu ou de mot de passe changé) :

- lecture : `home`, `meta`, `books`, `testimonies`, `clips`, `events`, `news`, `magazine`, `bible/{version}/{livre}/{chapitre}`, `bible/search`, `meditation`, `search` ;
- compte : `auth/login`, `auth/register`, `me`, `notifications` (liste, lu, préférences), `push` (jeton Expo) ;
- contribution : `testimonies` (POST, mêmes règles que le formulaire du site), `upload`.

Les notifications push passent par le service Expo (`user_devices.kind = 'expo'`, migration `0006`),
en plus du Web Push du site.

## Tests

```bash
npm test                                         # logique métier (références, répétition espacée, vidéo, gouvernance)
psql "$DATABASE_URL_TEST" -f db/tests/security_workflow.sql   # RLS et workflow, sur une base de test
```

## Webradio

`/radio` (site) et l'écran Radio de l'application : une grille de pistes audio (prédications, louange,
enseignements, prières…) diffusée en boucle. Tout le monde entend la même piste à la même seconde : la position
est calculée à partir de l'heure de début de la grille (`src/lib/radio.ts`), sans serveur de streaming. L'écoute
continue pendant la navigation et écran verrouillé ; la piste suivante s'enchaîne seule.

Administration → Webradio (`radio.manage` : responsable média, comité) : ouvrir/couper l'antenne, ajouter une
piste (lien https direct vers un MP3/M4A ; la durée est lue dans le fichier), réordonner, désactiver.
Modifier la grille ne coupe pas la piste en cours. API : `GET /api/v1/radio` (migration 0012).

**Récupération et programmation intelligente (Groq, migration 0013).** Dans Administration → Webradio :
déposer des fichiers audio (stockés dans Neon en morceaux de 3 Mo, 300 Mo max, lus par plages de 2 Mo), ou
récupérer ceux d'une source en ligne (élément archive.org, flux podcast RSS, page web listant des MP3, liens
directs). Chaque piste est analysée : balises ID3, deux courts passages extraits par ffmpeg et transcrits par
Whisper (`whisper-large-v3-turbo`), puis classement par `openai/gpt-oss-120b` (type, thème, série et épisode,
résumé ; consigne de ne rien inventer). Programmation « par thème » ou « par série » : épisodes dans l'ordre,
louange répartie entre les messages, piste en cours jamais coupée. Variable requise sur Vercel : `GROQ_API_KEY`
(facultatif : `GROQ_MODEL`). Le compte Groq gratuit transcrit au plus 30 min d'audio par heure (~3 min par piste).

## Comprendre la Bible

Méthode d'enseignement « de la vision globale à la révélation des principes » (`/comprendre`) : 7 niveaux
(Bible entière → Testaments → 10 groupes de livres → fiche de chacun des 66 livres → chapitres → versets →
application personnelle), parcours transversaux par principes spirituels, charte doctrinale et méthodologique.
Les niveaux 5 à 7 renvoient à la Bible, à la recherche et à la méditation. Chaque fiche de livre suit
14 rubriques (identité, résumé, objectif divin… méditation), un tableau des principes et les connexions bibliques ;
les références écrites en toutes lettres deviennent des liens vers la Bible.

Contenus dans `teaching_entries` (migration 0011, avec le texte de départ : Bible entière, Testaments, groupes,
Genèse, 12 parcours, charte). Administration → Comprendre la Bible : l'équipe éditoriale (`teaching.write`) rédige
et soumet ; le comité (`teaching.publish`) valide, publie, modifie une fiche publiée ou la retire (garanti en base).
API : `GET /api/v1/understanding`, `/understanding/books/{osis}`, `/understanding/groups/{key}`.

## Chapitres lus

Sous chaque chapitre, « J'ai lu ce chapitre » le marque pour la traduction affichée. Les chapitres lus
apparaissent en couleur : une couleur par traduction (LSG bleu, Martin violet, Darby vert, KJF or), dans la
grille du livre, la liste des chapitres et la page Bible (part lue par livre ; un livre s'ouvre sur le premier
chapitre non lu). Pas de série ni d'objectif : seulement de quoi se retrouver. Visiteur : gardé sur l'appareil ;
membre : dans le compte (table `bible_chapter_reads`, RLS propriétaire), partagé entre le site et l'application,
la lecture faite avant la connexion y est ajoutée. API : `GET/POST /api/v1/me/reading`, `POST /api/v1/me/reading/import`.

## Prière, audio, inscriptions et dons

- **Sujets de prière** (`/priere`, onglet Espace de l'application) : réservés aux membres connectés, publication directe (5 par jour au plus), anonymat possible, « Je prie pour toi » une fois par jour, notification à l'auteur (une par jour), « Prière exaucée » avec un mot. Signalement : masqué automatiquement après 3 signalements ; le comité (`prayer.moderate`) rétablit ou supprime dans Administration → Prière.
- **Prédications audio** : champ « Fichier audio » (lien https vers un MP3) sur chaque vidéo. Site : lecteur persistant pendant la navigation, commandes de l'écran verrouillé (Media Session), vitesse, reprise. Application : `expo-audio`, lecture écran verrouillé et en arrière-plan. Page `/ecouter`, filtre « Audio » dans Vidéos.
- **Inscriptions aux programmes** : à ouvrir par programme (capacité, places par inscription). « Je participe », liste des inscrits et export CSV dans l'administration, fichier agenda `.ics` (rappels la veille et 1 h avant), rappels serveur la veille et le jour même (tâche quotidienne), rappels locaux dans l'application (veille 19 h et 1 h avant).
- **Dons** : Administration → Dons (lien de la plateforme MSA, message, autres moyens). Le site et l'application ouvrent la plateforme dans le navigateur, sans paiement intégré (règle de l'App Store).

## Mise en production

Déjà en place :
- connexion limitée à 8 échecs par e-mail (40 par adresse IP) toutes les 15 minutes, sur le site et l'API ;
- suppression du compte par l'utilisateur (Mon espace, site et application ; `DELETE /api/v1/me`) — exigée par l'App Store et Google Play ;
- l'API `/api/v1` n'accepte que le jeton Bearer (le cookie du site y est ignoré, pas de CSRF possible) ;
- page d'erreur, politique de confidentialité couvrant l'application, fiche des stores dans `mobile/STORE.md`.

Reste à faire par MSA :
- Remplacer le logo redessiné (`public/brand/`) par le fichier officiel MSA.
- Remplacer les contenus de démonstration encore en ligne : témoignages fictifs, programmes passés, lien BDM `bdm-magazine.example`, extraits vidéo.
- Ajouter les livres Sophos (Administration → Sophos).
- Renseigner le lien de la plateforme de dons (Administration → Dons) et héberger les MP3 des prédications.
- Faire valider la politique de confidentialité (`/confidentialite`) puis retirer l'avertissement ; renseigner `NEXT_PUBLIC_CONTACT_EMAIL` (adresse de contact affichée).
- E-mails de notification : renseigner `BREVO_API_KEY` et `EMAIL_FROM` (la colonne « E-mail » des préférences n'apparaît qu'ensuite).
- Obtenir les licences NEG / Segond 21 avant de les activer.
- Application : comptes Apple Developer (99 $/an) et Google Play (25 $), puis `eas init`, `eas build` et `eas submit` (voir `mobile/README.md`).
- Surveiller l'espace Neon (0,5 Go sur l'offre gratuite) : le total des fichiers est affiché dans Statistiques.

Maquettes de référence : `docs/maquettes/`.
