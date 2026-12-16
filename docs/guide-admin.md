# Guide de l'administration

Adresse : `https://<domaine>/admin`. Connexion par e-mail et mot de passe (lien « Mot de passe oublié ? » sur la page de connexion).

## Le site public = la page vitrine (décembre 2026)
Le site public est la page unique issue de la maquette de la maison. **Tout son contenu se modifie dans « Site vitrine »** (menu de gauche), par les administrateurs et les éditeurs :

| Onglet | Ce qu'on y change |
|---|---|
| Textes et photos | Titre de l'onglet, logo, description Google, bannière d'accueil, encart saisonnier (Noël, masquable), Événements, La maison, mentions sous les produits, mention allergènes, mention « Prix provisoires » (laisser vide pour la masquer) |
| Produits | Nom, prix (DT), visible / masqué, description, catégorie, photo, « sur commande », ordre de mise en avant ; ajout, suppression, réordonnancement |
| Catégories | Les filtres au-dessus des produits (« Tout » est automatique) |
| Parfums | Les parfums du coffret à composer : nom, couleurs coque / garniture, photo |
| Coffret à composer | Tailles (nombre de macarons) et prix |
| Boutiques | Nom, type, horaires affichés, heures d'ouverture / fermeture (badge « Ouvert maintenant »), lien itinéraire, photo ; leur nom alimente le choix du lieu de retrait |
| Contact | Téléphone, compte Instagram, Facebook, Glovo |

- Chaque onglet s'**enregistre séparément** (pastille rose = modifications non enregistrées). Le site est mis à jour immédiatement après l'enregistrement.
- **Contenu d'origine** remet l'onglet tel qu'il était dans la maquette.
- Photos : « Photos du site » (les photos livrées avec la maquette) ou « Médiathèque » (import de nouvelles photos). Une photo de la médiathèque n'est acceptée que si ses droits sont **« Utilisation autorisée »**.
- Le serveur refuse les valeurs invalides (prix négatif, lien non https, compte Instagram mal écrit, doublons, heures incohérentes) et toutes les modifications sont tracées dans le Journal.
- Les prix de la maquette sont **provisoires** : confirmez-les, puis videz la mention « Prix provisoires ». La mention allergènes doit être validée par la maison.

Les écrans de l'ancien catalogue en base (produits, collections, saveurs, coffrets, occasions, accueil, annonces, Instagram, import / export) ne servent plus au site public : ils sont retirés du menu mais restent accessibles par leur adresse (`/admin/produits`, etc.) pour consultation. Les sections ci-dessous les décrivent.

## Règle d'or : vérifier avant de publier
Chaque fiche a deux réglages :
- **Statut** : Brouillon (invisible), Publié, Archivé.
- **Vérification** : À valider, Source tierce, Vérifié, Rejeté.

Seule une fiche **Vérifiée** peut être **Publiée** (la base de données le refuse sinon). Les brouillons créés lors de l'audit portent des noms provisoires et des notes internes indiquant leur source : à confirmer avant toute publication. Le bouton **Prévisualiser** montre la fiche telle qu'elle apparaîtra, même en brouillon.

## Rôles
| | Administrateur | Éditeur |
|---|---|---|
| Produits, catégories, collections, saveurs, coffrets, occasions, boutiques, accueil, annonces, médias, Instagram | oui | oui |
| Demandes clients (statut, notes) | oui | oui |
| Suppressions définitives | oui | non |
| Paramètres, utilisateurs, journal | oui | non |

## Tableau de bord
Compteurs du site vitrine (produits visibles / masqués, catégories, parfums, médias), liste « À vérifier » (prix provisoires, produits sans photo ou sans catégorie, droits des photos, mentions légales), résumé du site et activité récente.

## Produits
1. **Produits › Nouveau** : nom (l'adresse de page se remplit seule), catégorie, type, période, disponibilité.
2. **Prix (DT)** : saisir `43,000` ; laisser vide pour afficher « Nous contacter ». Ne jamais saisir un prix non confirmé.
3. **Photographies** (panneau de droite) : choisir dans la médiathèque, l’étoile désigne la couverture, les flèches changent l’ordre.
4. **Variantes** : formats (6, 12, 24 pièces…) avec leur prix propre.
5. **Saveurs, collections, occasions** : cocher puis « Enregistrer ».
6. **Publication** : Vérification = Vérifié, Statut = Publié ; dates facultatives de publication/retrait programmés.
7. Actions : Dupliquer, Supprimer (admin). Dans la liste : sélection multiple pour publier, dépublier, archiver, mettre en avant, marquer (in)disponible, vérifier.

## Médiathèque
**Importer** › glisser-déposer plusieurs fichiers. Les images sont redimensionnées (≤ 2400 px) et converties en WebP avant envoi ; recadrage (1:1, 4:5, 3:2, 16:9) et point focal disponibles. Renseignez le **texte alternatif**, le dossier, l'origine et le **statut des droits** : un média dont les droits ne sont pas « Autorisés » n'apparaît jamais sur le site. Vidéos MP4/WebM acceptées.

## Page d'accueil et annonces
**Page d'accueil** : chaque section (héros, univers, sélection, saveurs, art d'offrir, collections, savoir-faire, événements, Instagram, boutiques) a ses textes, boutons, visuel (ou vidéo pour le héros), ordre et visibilité. Une section sans contenu publié se masque d'elle-même.
**Annonces** : bandeau du haut, avec dates de début et de fin.

## Instagram
1. **Instagram › Nouveau** : coller l'URL d'une publication de la marque.
2. Associer l'image (importée dans la médiathèque avec droits confirmés).
3. Lier à un produit existant ou **créer un brouillon de produit** depuis la publication.
4. Cocher « Afficher dans la galerie » une fois validé.
Aucune récupération automatique n'est faite sans l'API officielle.

## Boutiques
Adresse, téléphone, horaires (lignes jours/heures), lien Google Maps, coordonnées GPS, photo. Publier après vérification.

## Demandes clients
Onglets **Demandes de devis** et **Messages**. Statuts : Nouveau, En cours, Contacté, Devis envoyé, Traité, Archivé. Notes internes invisibles du client. Image d'inspiration consultable 10 minutes par lien sécurisé. **Exporter (CSV)** selon le filtre. Données personnelles : ne pas les copier hors de l'outil sans nécessité ; supprimer les demandes anciennes (admin).

## Import / export
- Export CSV (Excel, séparateur « ; ») ou JSON de chaque catalogue.
- Import produits : choisir le fichier, **Prévisualiser** (erreurs, doublons, catégories inconnues), puis **Confirmer l'import**. Les produits créés restent en brouillon ; un prix n'est accepté que pour une fiche vérifiée. Rapport d'erreurs téléchargeable.
- Mise à jour groupée des prix : colonnes `slug ; price_dt ; variant`. Modèles dans `data/`.

## Paramètres (administrateur)
Identité (logo, favicon), coordonnées et réseaux, modalités de commande, **fonctionnalités** (n'activer un service que s'il existe vraiment : événements, cadeaux d'entreprise, composition de coffret, WhatsApp…), Notre histoire, SEO, mentions légales, couleurs autorisées, langues, intégration Instagram.

## Utilisateurs et journal (administrateur)
Inviter un membre (e-mail d'invitation), changer son rôle, désactiver un compte (déconnexion immédiate). Le **journal** liste chaque création/modification/suppression avec son auteur.

## Mon compte
Nom affiché et changement de mot de passe.
