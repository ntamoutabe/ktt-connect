# KTT Connect — MVP PWA

Première version de KTT Connect, assistant personnel de préparation et d'organisation des messages.

## Fonctionnalités
- Rédaction par catégorie.
- Répertoire local : contacts individuels, groupes et listes de diffusion.
- Historique des messages enregistrés.
- Ouverture de WhatsApp avec le texte prérempli.
- Export/import JSON de sauvegarde.
- Cache hors ligne du shell de l'application.

## Limites importantes
- Le partage WhatsApp est manuel : KTT Connect ne lit pas les conversations et n'envoie aucun message tout seul.
- Pour un contact individuel avec numéro, le lien ouvre directement la conversation avec le texte prérempli.
- Pour un groupe ou une liste de diffusion, WhatsApp s'ouvre avec le texte prérempli et l'utilisateur doit sélectionner la conversation.
- Les données sont stockées dans le navigateur de l'appareil. L'effacement des données du navigateur peut les supprimer. Exporter régulièrement une sauvegarde.
- Une PWA doit être publiée sur une adresse HTTPS pour être installable et utiliser le service worker. Ouvrir simplement index.html ne suffit pas pour l'installation.

## Mise en ligne
Publier tous les fichiers de ce dossier sur un hébergement statique HTTPS (par exemple un hébergement web statique). Ensuite ouvrir l'adresse dans Chrome sur Android, puis choisir « Installer l'application » ou « Ajouter à l'écran d'accueil ».

## Test local
Un serveur local est nécessaire pour tester le service worker. Depuis ce dossier :
`python -m http.server 8000`
Puis ouvrir `http://localhost:8000` sur l'appareil ou dans un navigateur de développement.


## Version 1.1 — Import de contacts
- Sélection volontaire de contacts Android via la Contact Picker API sur navigateurs compatibles.
- Les contacts ne sont pas lus en arrière-plan ; le formulaire manuel reste une solution de repli.

## Version 1.2 — Gestion des groupes et listes
- Le champ du numéro est désormais visible uniquement pour les contacts individuels.
- Les groupes WhatsApp et listes de diffusion sont enregistrés par leur nom, sans numéro.
- Au partage, WhatsApp s'ouvre avec le texte prérempli ; l'utilisateur sélectionne lui-même le groupe ou la liste et confirme l'envoi.
