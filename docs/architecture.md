# Architecture

## Vue d'ensemble
```
Navigateur ──► Next.js 16 (App Router, Vercel)
                 ├─ pages publiques : ISR 60 s, lecture anonyme (clé publique, RLS)
                 ├─ /admin : rendu dynamique, session Supabase (cookies), RLS par rôle
                 ├─ Server Actions : formulaires, CRUD, import/export (validation serveur)
                 └─ proxy.ts : protège /admin, rafraîchit la session, en-têtes no-store/noindex
Supabase ──► PostgreSQL (RLS forcée) · Auth (e-mail + mot de passe) · Storage (media public, demandes privé)
```

## Arborescence
```
src/app/(site)/…        pages publiques (accueil, catalogue, produits/[slug], boutiques, contact…)
src/app/admin/…         connexion, tableau de bord, ressources génériques, demandes, paramètres…
src/app/actions/        actions publiques (contact, devis, coffret composé)
src/components/site     composants du site      src/components/admin  composants du back-office
src/lib/data            lectures publiques (cache)  src/lib/admin  configuration des ressources, validation, import
supabase/migrations     schéma, sécurité, données initiales
supabase/tests          tests SQL (RLS + règles métier) sur PostgreSQL local
tests/unit              tests Vitest            tests/e2e  pile locale + scénario Playwright
```

## Base de données (tables)
profiles, roles, products, product_variants, product_images, categories (hiérarchiques), collections (programmables), flavors, product_flavors, product_collections, product_occasions, gift_boxes, gift_box_options, gift_box_flavors, occasions, media, instagram_posts, homepage_sections, banners, stores, quote_requests, contact_messages, site_settings, audit_logs, rate_limits.

Règles clés :
- **Prix en millimes entiers** (`price_millimes int`) ; affichage « 58,000 DT ». Prix nul → « Nous contacter ».
- Contrainte `status <> 'published' or verification = 'verifie'` sur produits, collections, saveurs, coffrets, boutiques : **impossible de publier une information non vérifiée**, même par erreur ou via l'API.
- Publication programmée (`publish_at`, `unpublish_at`, `starts_at`, `ends_at`) évaluée par des fonctions SQL de visibilité utilisées dans les politiques RLS.
- Médias publiés uniquement si `rights_status = 'autorise'`.
- Journal automatique (trigger) sur 17 tables : auteur, action, champs modifiés.

## Sécurité
- RLS **activée et forcée** sur toutes les tables. Anonyme : lecture des seuls contenus publiés et visibles ; aucune écriture directe.
- Formulaires publics → fonctions `submit_contact_message` / `submit_quote_request` (SECURITY DEFINER) : consentement obligatoire, limitation 5 envois/heure par empreinte d'IP (SHA-256 salée, IP jamais stockée en clair) et 200/heure au total ; pot de miel + délai minimal côté serveur.
- Rôles : **admin** (tout, dont paramètres, utilisateurs, suppressions, journal) ; **éditeur** (contenus, médias, demandes). Un compte créé est inactif par défaut ; le dernier administrateur actif ne peut pas être rétrogradé.
- Clé `service_role` uniquement côté serveur (invitations, dépôt des pièces jointes de devis) ; jamais exposée au navigateur.
- Envois : images converties en WebP (navigateur pour la médiathèque, `sharp` côté serveur pour les devis, ≤ 4 Mo, type vérifié par décodage) ; bucket `demandes` privé, consultation par URL signée de 10 minutes.
- En-têtes : HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy ; `/admin` en `noindex` et `no-store`.
- Exports CSV protégés contre l'injection de formules.

## Évolutions préparées
- **Langues** : champ `translations jsonb` sur les contenus, réglage `locales` (fr, ar avec `dir="rtl"`, en).
- **Paiement en ligne** : non proposé. Les prix, variantes et la table `quote_requests` permettent d'ajouter un panier/commande sans refonte ; aucune mention de paiement n'apparaît sur le site.
- **API Instagram Graph** : réglage `instagram_api` + variables `INSTAGRAM_ACCESS_TOKEN` / `INSTAGRAM_USER_ID`.
