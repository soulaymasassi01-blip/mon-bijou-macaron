# Mon Bijou Macaron — site vitrine et administration

Site vitrine premium et back-office complet pour la maison de macarons tunisienne Mon Bijou Macaron.
Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion · Supabase (PostgreSQL, Auth, Storage, RLS) · Vercel.

## Principes
- **Aucune information inventée** : produits, prix, allergènes, avis, histoire. Les données relevées lors de l'audit sont en **brouillon « à valider »** ; la base refuse de publier une fiche non vérifiée. Sans prix confirmé : « Nous contacter ».
- Services non confirmés (événements, cadeaux d'entreprise, composition de coffret, WhatsApp) **désactivés** jusqu'à validation.
- Palette et typographies **provisoires**, non présentées comme la charte officielle.

## Démarrage rapide
```bash
npm install
cp .env.example .env.local   # renseigner les clés Supabase
npm run dev
```
Détails : [docs/installation.md](docs/installation.md).

## Documentation
| Document | Contenu |
|---|---|
| [docs/rapport-instagram.md](docs/rapport-instagram.md) | Audit Instagram, sources, identité visuelle |
| [docs/informations-manquantes.md](docs/informations-manquantes.md) | Ce que la marque doit fournir |
| [docs/architecture.md](docs/architecture.md) | Architecture, base de données, sécurité |
| [docs/design-system.md](docs/design-system.md) | Couleurs, typographies, composants |
| [docs/installation.md](docs/installation.md) | Installation locale |
| [docs/deploiement.md](docs/deploiement.md) | Mise en production Vercel + Supabase |
| [docs/guide-admin.md](docs/guide-admin.md) | Guide utilisateur de l'administration |
| [docs/resultats-tests.md](docs/resultats-tests.md) | Résultats des tests |
| [docs/configurations-restantes.md](docs/configurations-restantes.md) | Configuration restante |

## Données
`supabase/migrations/` (schéma, sécurité, données initiales) · `data/inventaire-produits.{csv,json}` · `data/boutiques.json` · `data/inventaire-photos.json` · `data/modele-import-produits.csv` · `data/modele-mise-a-jour-prix.csv`.

## Scripts
`dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:db`, `test:e2e`, `admin:create`, `db:seed-json`.
