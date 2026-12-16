# Configurations restantes

## Infrastructure (à faire par le responsable technique)
- [x] Projet Supabase dédié créé (`mon-bijou-macaron`, réf. `xzgodkjieyaaetglpjzj`, Francfort) et migrations appliquées.
- [x] Supabase Auth : inscriptions publiques désactivées, mot de passe ≥ 10 caractères.
- [ ] Supabase Auth : remplacer l'URL du site (actuellement `http://localhost:3100`) et ajouter `https://<domaine>/admin/auth/callback` une fois le domaine connu ; e-mails en français ; SMTP du domaine.
- [ ] Créer le projet Vercel (le jeton connecté à cette session n'a pas le droit de créer un projet), renseigner les variables (dont `SUPABASE_SERVICE_ROLE_KEY` et `IP_HASH_SALT` secrètes).
- [ ] Domaine personnalisé + mise à jour de `NEXT_PUBLIC_SITE_URL`.
- [x] Premier administrateur créé (compte de la personne qui gère le projet). Mot de passe à définir via « Mot de passe oublié ? » une fois le site déployé et l’URL du site mise à jour dans Supabase Auth.
- [ ] Google Search Console (code dans Paramètres › SEO) et envoi du sitemap.
- [ ] Facultatif : API Instagram Graph (compte professionnel, jeton longue durée en variable d'environnement).
- [ ] Facultatif : supervision (Vercel Analytics/Speed Insights) — à déclarer dans la politique de confidentialité si activé.

## Contenu (à faire par la marque — voir `informations-manquantes.md`)
- [ ] Logo, photos et droits.
- [ ] Validation des 12 brouillons produits (ou suppression), prix boutique.
- [ ] Boutiques : adresses, horaires, téléphones (trancher La Marsa).
- [ ] Coordonnées publiques, WhatsApp éventuel.
- [ ] Mentions légales complètes, puis publication.
- [ ] Activation des seuls services réellement proposés.
- [ ] Validation de la palette (ou fourniture de la charte).

## Hors périmètre actuel (architecture prête)
- Paiement et commande en ligne.
- Versions arabe (RTL) et anglaise : traductions à fournir.
