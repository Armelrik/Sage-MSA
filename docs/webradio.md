# Radio MSA

Route : `/radio`. Configurer `RADIO_STREAM_URL` avec une URL HTTPS publique Icecast/AzuraCast, sans identifiants. Sans flux, la page indique que la radio est en préparation. Le navigateur lit directement le flux, sans proxy Vercel.

## Suite
- Importer les fichiers audio originaux autorisés par le ministère dans AzuraCast.
- Programmer les rotations 24h/24 et un flux MP3 48–64 kb/s.
- Intégrer le lecteur au fournisseur audio global existant pour la navigation continue.
- Ajouter la navigation, les métadonnées en cours, la grille de programmes et les statistiques.
- Synchroniser les métadonnées YouTube via l’API officielle, sans extraction audio.
- Tester compilation, iOS/Android, verrouillage écran, interruptions et reconnexion avant publication.
- Référencer la station dans les annuaires après validation du flux.

Aucun serveur ni abonnement n’est provisionné par ce commit.
