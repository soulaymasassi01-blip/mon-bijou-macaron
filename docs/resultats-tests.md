# Résultats des tests — 16 décembre 2026

| Suite | Commande | Résultat |
|---|---|---|
| TypeScript | `npm run typecheck` | 0 erreur |
| ESLint | `npm run lint` | 0 erreur, 0 avertissement |
| Build de production | `npx next build` | réussi (45 routes) |
| Tests unitaires (Vitest) | `npm test` | **27/27** |
| Tests SQL / RLS (PostgreSQL 16 local) | `npm run test:db` | **43/43** |
| Bout en bout (Playwright, Chromium) | `npm run test:e2e` | **23/23** |

## Unitaires (tests/unit)
Prix en millimes (format « 58,000 DT », analyse des saisies, refus des formats ambigus) ; slug, liens tel/WhatsApp ; CSV (échappement, injection de formules, BOM, détection du séparateur) ; plan d'import (brouillon forcé, prix refusé si non vérifié, doublons, catégorie inconnue, mode création seule) ; mise à jour des prix ; recherche sans accents, filtres (catégorie + sous-catégories, saveur, pièces, prix) et tris ; validation des formulaires publics ; validation serveur du back-office (publication bloquée sans vérification, dates à l'heure de Tunis, valeurs par défaut).

## SQL / RLS (supabase/tests/rls_tests.sql)
Anonyme : ne voit que le publié/vérifié/visible, ne peut ni écrire ni lire demandes, profils, journal ou réglages privés ; envoi de formulaire via RPC uniquement, consentement exigé, limitation de débit (6e envoi refusé). Éditeur : gère le contenu, ne peut ni supprimer les entités principales, ni modifier les réglages, ni changer son rôle. Administrateur : tous droits, journal lisible ; impossible de retirer le dernier administrateur. Contraintes : publication impossible sans vérification ; collections programmées invisibles hors période.

## Bout en bout
Pile locale **de test** : PostgreSQL 16 avec les vraies migrations, PostgREST 12, et une passerelle (`tests/e2e/mock-gateway.mjs`) qui **simule** Supabase Auth et Storage. Scénario : accueil sans contenu inventé (aucun prix, aucune mention « meilleure vente ») ; catalogue vide ; formulaire de contact (erreurs puis envoi, enregistrement en base) ; protection de /admin ; mauvais mot de passe ; connexion ; tableau de bord ; demande : statut + note persistés ; export CSV ; édition d'un brouillon et aperçu ; refus de publier sans vérification ; création publiée visible sur le site public ; envoi d'image converti en WebP et servi ; activation d'un service dans les paramètres ; devis avec image d'inspiration en stockage privé consultée par lien signé ; aperçu d'import avec erreurs ; journal ; invitation d'un éditeur ; suppression ; déconnexion ; responsive mobile (390 px) et tablette (820 px) sans débordement. Aucune erreur dans la console. Captures : `docs/captures/`.

## Anomalies trouvées et corrigées pendant les tests
1. Champ numérique vide (ordre de mise en avant) envoyé à `null` sur une colonne obligatoire → création de produit impossible. Corrigé (valeurs par défaut) + test.
2. Après une erreur de validation, React 19 réinitialisait les formulaires : saisie perdue (site et administration) et horodatage anti-robot effacé, ce qui faisait passer un vrai client pour un robot. Corrigé (soumission sans réinitialisation, horodatage stable).
3. E-mail effacé après un mot de passe erroné. Corrigé.
4. Barre latérale d'administration : section « Gestion » masquée sur écran de 900 px. Corrigé.

## Limites
- L'authentification et le stockage ont été testés contre une **simulation** ; un test de recette sur un vrai projet Supabase reste à faire (création du projet non effectuée sans votre accord).
- Pas de test sur Safari/iOS réel ni de mesure Lighthouse en production.

## Recette sur le vrai projet Supabase — 16 décembre 2026
Projet dédié `mon-bijou-macaron` (réf. `xzgodkjieyaaetglpjzj`, région eu-central-1), créé vide, les 3 migrations appliquées sans erreur (104 politiques RLS, RLS forcée, déclencheur de création de profil actif). Site lancé en local (`next start`) contre cette base, scénario Playwright : **21/22 étapes réussies**, avec la vraie authentification et le vrai stockage. L'étape restante échoue à cause du bac à sable (le client HTTP de test ne passe pas par le proxy). Une vérification manuelle a confirmé que l'image est bien servie en `image/webp` (HTTP 200). L'invitation d'un éditeur n'a pas été jouée pour ne pas envoyer de vrai e-mail vers une adresse inexistante.

Contrôles directs avec la clé publique (anonyme) : aucun brouillon visible, demandes / profils / réglages privés illisibles (liste vide), écriture directe refusée (401), statistiques refusées. `npm run admin:create` testé avec succès.

Après la recette, toutes les données de test ont été supprimées (messages, devis, médias et fichiers stockés). Le service Événements a été remis à « désactivé » et le compte administrateur de recette a été supprimé. La base est revenue à l'état du seed : 12 brouillons, 2 boutiques en brouillon, aucun utilisateur. Seul le journal garde la trace de la recette.
