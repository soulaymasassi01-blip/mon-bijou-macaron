# Installation (développement)

## Prérequis
- Node.js ≥ 20.9, npm.
- Un projet Supabase (gratuit pour démarrer) : https://supabase.com.

## 1. Dépendances
```bash
npm install
```

## 2. Base de données
Dans Supabase › SQL Editor, exécuter **dans l'ordre** :
1. `supabase/migrations/20261216000001_schema.sql`
2. `supabase/migrations/20261216000002_security.sql`
3. `supabase/migrations/20261216000003_seed.sql`

(ou, avec la CLI Supabase : `supabase link` puis `supabase db push`).

Le seed crée les réglages, les sections de l'accueil, les occasions (inactives) et les **brouillons à valider** ; rien n'est publié.

## 3. Variables d'environnement
```bash
cp .env.example .env.local
```
Renseigner `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Settings › API), `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement), `IP_HASH_SALT` (chaîne aléatoire, ex. `openssl rand -hex 32`) et `NEXT_PUBLIC_SITE_URL`.

## 4. Authentification Supabase
Authentication › URL Configuration :
- Site URL : l'URL du site.
- Redirect URLs : `http://localhost:3000/admin/auth/callback` et `https://<domaine>/admin/auth/callback`.

Désactiver les inscriptions publiques (Authentication › Providers › Email › « Allow new users to sign up » : off). Les comptes sont créés par invitation depuis l'administration.

## 5. Premier administrateur
```bash
npm run admin:create -- admin@exemple.tn "Prénom Nom"
```
Le mot de passe est demandé dans le terminal.

## 6. Lancer
```bash
npm run dev
```
Site : http://localhost:3000 — administration : http://localhost:3000/admin

## Commandes utiles
| Commande | Rôle |
|---|---|
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Tests unitaires (Vitest) |
| `npm run test:db` | Tests SQL/RLS sur un PostgreSQL local jetable |
| `npm run test:e2e` | Pile locale + scénario Playwright complet (voir `resultats-tests.md`) |
| `npm run db:seed-json` | Sauvegarde JSON du contenu (sans données personnelles) |
