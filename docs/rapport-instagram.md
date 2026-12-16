# Rapport d'audit — compte Instagram @mon.bijou.macaron

Date du relevé : 16 décembre 2026. Source demandée : https://www.instagram.com/mon.bijou.macaron/

## 1. Méthode et limites

| Tentative | Résultat |
|---|---|
| Consultation directe du profil (requête HTTP) | Redirection vers la page de connexion Instagram (HTTP 302) |
| Lecture par un agent de navigation | Refus du serveur (HTTP 429, limitation) |
| API officielle Instagram Graph | Non disponible : nécessite un compte professionnel relié et un jeton fourni par la marque |

Conformément au cahier des charges, **aucun contournement** n'a été tenté (pas de scraping authentifié, pas de service tiers d'extraction, pas de faux compte). Les publications, légendes, photos, commentaires et stories n'ont donc **pas** pu être consultés.

À défaut, des **sources publiques secondaires** ont été relevées (extraits de moteur de recherche, plateformes de livraison, annuaires). Elles sont traitées comme **non vérifiées** : rien de ce qu'elles contiennent n'est publié sur le site.

## 2. Ce qui a pu être relevé (à confirmer)

### Profil (extraits de moteur de recherche)
- Nom du compte : `mon.bijou.macaron`.
- Audience indicative : environ 55 000 abonnés et près de 985 publications (chiffres d'un extrait indexé, non datés — **non utilisés sur le site**).
- Bio : mentionne une boutique à **El Menzah 5**, ouverte **tous les jours de 10h à 20h**, et un **corner au Monoprix Zéphyr (La Marsa)**, **10h–19h30**.
- Un Linktree est cité ; il renverrait aussi vers `instagram.com/monbijoumacaron` (second identifiant possible, à clarifier).

### Facebook (extrait)
- Page « Mon Bijou Macaron », environ 10 600 mentions « J'aime » (indicatif), téléphone **+216 94 306 482**.

### Annuaires
- Adresse : **02 bis rue de la Liberté, El Menzah 5, Ariana 2091** (plurielle.tn, wanderboat.ai).
- Un site `monbijoumacaron.com` est mentionné ; il n'a pas pu être consulté (statut inconnu).

### Plateformes de vente tierces
Glovo, Yassir, resaprivee.com, intishop.tn, founa.com référencent des coffrets de 6, 9, 12, 20, 24, 30, 40 et 55 macarons, un « 1 kg de macarons », des box enfants et des macarons glacés. Les prix relevés diffèrent selon les plateformes (ex. coffret de 24 : 58,000 DT sur Glovo contre 38,000 DT sur founa.com) : ce sont des **prix de revendeurs**, pas des prix officiels. Détail : `data/inventaire-produits.csv`.

## 3. Comparaison avec les informations du brief

| Élément | Brief | Sources publiques | Décision |
|---|---|---|---|
| El Menzah | Rue de la Liberté, +216 94 306 482 | 02 bis rue de la Liberté, Ariana 2091 ; même numéro | Cohérent — enregistré en **brouillon** en attente de confirmation |
| La Marsa | 25, rue des Fleurs, +216 55 663 322 | Corner Monoprix Zéphyr, La Marsa | **Contradiction** — à trancher par la marque |

## 4. Identité visuelle (phase 3)

Sans accès aux publications, **aucune charte n'a pu être extraite**. Le site applique une palette **provisoire** (crème, ivoire, rose poudré, pistache, cacao, champagne) cohérente avec l'univers d'une maison de macarons haut de gamme, explicitement marquée « non officielle » (`site_settings.theme.is_official = false`). Le logo officiel n'est pas reproduit : le nom est composé en typographie en attendant le fichier fourni par la marque. Voir `design-system.md`.

## 5. Recommandations
1. Fournir l'accès à l'API Instagram Graph (compte professionnel) ou exporter les photos depuis le compte de la marque, avec accord sur les droits.
2. Valider produit par produit les noms, compositions, formats et **prix boutique**.
3. Confirmer les adresses, horaires et numéros (contradiction La Marsa).
4. Préciser si `monbijoumacaron.com` et `@monbijoumacaron` appartiennent à la marque.
