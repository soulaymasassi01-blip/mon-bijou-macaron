# Déploiement (Vercel + Supabase)

## 1. Supabase (production)
1. Créer un projet dédié (région la plus proche : Europe, ex. Francfort ou Paris).
2. Appliquer les 3 migrations (voir `installation.md`).
3. Authentication : URL du site, URL de redirection `https://<domaine>/admin/auth/callback`, inscriptions publiques désactivées, modèles d'e-mails traduits en français (invitation, réinitialisation).
4. Recommandé : SMTP personnalisé (Authentication › SMTP) pour des e-mails envoyés depuis le domaine de la marque.
5. Vérifier Storage : buckets `media` (public) et `demandes` (privé) créés par la migration.

## 2. Vercel
1. Importer le dépôt (framework détecté : Next.js).
2. Variables d'environnement (Production et Preview) :

| Variable | Exposition |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | publique |
| `NEXT_PUBLIC_SUPABASE_URL` | publique |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publique (protégée par RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **secrète**, serveur uniquement |
| `IP_HASH_SALT` | **secrète** |
| `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_USER_ID` | secrètes, facultatives |

3. Déployer, puis créer l'administrateur : `npm run admin:create` en local avec les variables de production.
4. Domaine : ajouter le domaine dans Vercel, puis mettre à jour `NEXT_PUBLIC_SITE_URL` et les URL Supabase.

## 3. Après mise en ligne
- Soumettre `https://<domaine>/sitemap.xml` à Google Search Console (code de vérification dans Paramètres › SEO).
- Contrôler la checklist « Avant la mise en ligne » du tableau de bord.
- Sauvegardes : Supabase (plan payant : sauvegardes quotidiennes) et/ou `npm run db:seed-json` régulier.

## Points d'attention
- Les envois de photos de la médiathèque passent directement du navigateur à Supabase Storage (pas de limite Vercel de 4,5 Mo) ; les pièces jointes de devis sont limitées à 4 Mo.
- Le cache des pages publiques est de 60 s ; chaque enregistrement dans l'administration invalide immédiatement les pages.
