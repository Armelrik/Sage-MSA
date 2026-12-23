# Sage MSA — application mobile (Android et iOS)

Application Expo (React Native) de la Maison de Sagesse et d'Adoration. Elle utilise
l'API JSON du site (`/api/v1`, voir `src/app/api/v1` à la racine du dépôt) : mêmes
comptes, mêmes témoignages, mêmes règles de confidentialité et de modération.

## Écrans

- **Accueil** : verset du jour, programme et vidéo à la une, témoignages, vidéos, programmes, News MSA, BDM.
- **Témoignages** : recherche, catégories, récit complet, versets associés, photos publiées, partage.
- **Bible** : versions, livres et chapitres, recherche, témoignages et prédications liés au chapitre.
- **Vidéos** : extraits et prédications (lecteur YouTube intégré, minutage de l'extrait).
- **Sophos** : la bibliothèque du Pasteur Jacques Amessan (thèmes, fiche du livre, lecture, achat, partage).
- **Mon temps** (Mon espace) : temps passé par jour et par rubrique, 7 derniers jours, part consacrée
  à la Bible, à la méditation et à la lecture ; objectif quotidien, rappel de pause, heure du coucher
  et écran de repos. Ces mesures restent sur le téléphone (`src/lib/usage.tsx`).
- **Mon espace** : connexion / inscription, suivi de mes témoignages, notifications et préférences,
  activation des notifications push, programmes, News, BDM, méditation du jour (journal gardé sur le téléphone).
- **Partager mon témoignage** : assistant en 6 étapes avec photos (galerie ou appareil photo), PDF,
  justificatifs médicaux confidentiels, versets, lien vidéo et consentements ; brouillon enregistré automatiquement.

## Développer

```bash
cd mobile
npm install
npx expo start            # puis ouvrir dans un « development build » (voir plus bas)
```

Par défaut l'application parle au site de production (`extra.apiUrl` dans `app.json`).
Pour un serveur local : `EXPO_PUBLIC_API_URL=http://192.168.x.x:3000 npx expo start`.

Contrôles : `npx tsc --noEmit`, `npx expo lint`, `npx expo-doctor`.

Expo Go ne suffit pas pour tout tester (notifications push, modules natifs) : utilisez un
*development build* (`eas build --profile development`).

## Publier sur les stores (EAS)

1. Créer un compte sur expo.dev, puis `npm install -g eas-cli` et `eas login`.
2. `eas init` dans `mobile/` : ajoute `extra.eas.projectId` à `app.json` (requis pour les notifications push).
3. **Android** : compte Google Play Console (25 $ une fois). Pour les push, créer un projet Firebase,
   ajouter l'application `org.msa.sage`, puis téléverser la clé de compte de service FCM V1 avec
   `eas credentials` (Android → Push Notifications).
4. **iOS** : compte Apple Developer (99 $/an). EAS crée les certificats et la clé APNs pendant le premier build.
5. Builds :
   - `eas build --profile preview --platform android` → APK à installer directement pour les tests ;
   - `eas build --profile production --platform all` → versions pour les stores ;
   - `eas submit --platform android` / `--platform ios` pour les envoyer à Google Play et App Store Connect.

Facultatif : définir `EXPO_ACCESS_TOKEN` dans Vercel si la « sécurité renforcée des push » est activée sur le projet Expo.

## Notifications push

Après connexion, *Mon espace → Notifications → Préférences → Activer les notifications push*.
Le jeton Expo du téléphone est enregistré pour le compte (`user_devices`, type `expo`) ; le serveur
envoie les notifications selon les préférences de chacun (`src/lib/notify/deliver.ts`). Un téléphone
ne reçoit que les notifications du dernier compte connecté, et la déconnexion désactive l'envoi.
