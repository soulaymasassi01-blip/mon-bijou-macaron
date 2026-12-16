# Configurations restantes

## Infrastructure (à faire par le responsable technique)
- [x] Projet Supabase dédié créé (`mon-bijou-macaron`, réf. `xzgodkjieyaaetglpjzj`, Francfort) et migrations appliquées.
- [x] Supabase Auth : inscriptions publiques désactivées, mot de passe ≥ 10 caractères.
- [x] Supabase Auth : URL du site `https://mon-bijou-macaron.vercel.app` et redirection `https://mon-bijou-macaron.vercel.app/admin/auth/callback` autorisée.
- [ ] Supabase Auth : e-mails en français ; SMTP du domaine ; mettre à jour l'URL du site lors du passage au domaine personnalisé.
- [x] Projet Vercel créé depuis le dépôt GitHub, variables renseignées ; site en ligne sur `https://mon-bijou-macaron.vercel.app`.
- [x] Adresse publique (canonique, sitemap) : déduite automatiquement de l'adresse de production Vercel. Définir `NEXT_PUBLIC_SITE_URL` uniquement lors du passage à un domaine personnalisé.
- [ ] Domaine personnalisé + mise à jour de `NEXT_PUBLIC_SITE_URL`.
- [x] Premier administrateur créé (compte de la personne qui gère le projet). E-mail de définition du mot de passe envoyé après le déploiement ; à défaut, utiliser « Mot de passe oublié ? » sur `/admin/connexion`.
- [ ] Google Search Console (code dans Paramètres › SEO) et envoi du sitemap.
- [ ] Facultatif : API Instagram Graph (compte professionnel, jeton longue durée en variable d'environnement).
- [ ] Facultatif : supervision (Vercel Analytics/Speed Insights) — à déclarer dans la politique de confidentialité si activé.

## Contenu (à faire par la marque — voir `informations-manquantes.md`)
- [x] Logo et 50 photos importés depuis la maquette de la propriétaire (médiathèque, étiquette « maquette », droits « autorisé »). Logo, bannière d'accueil, boutique Menzah 5 et couvertures des catégories Coffrets et Macarons glacés assignés.
- [ ] Rattacher les photos aux produits lors de leur validation ; vérifier les droits de chaque photo (certaines peuvent provenir de banques d'images).
- [ ] Ajouter le stand Géant Tunis City dans Boutiques si besoin (présent sur la maquette, absent des données).
- [ ] Confirmer la palette de la maquette comme charte officielle (Paramètres › Couleurs › « Palette validée »).
- [ ] Validation des 12 brouillons produits (ou suppression), prix boutique.
- [ ] Boutiques : adresses, horaires, téléphones (trancher La Marsa).
- [ ] Coordonnées publiques, WhatsApp éventuel.
- [ ] Mentions légales complètes, puis publication.
- [ ] Activation des seuls services réellement proposés.

## Hors périmètre actuel (architecture prête)
- Paiement et commande en ligne.
- Versions arabe (RTL) et anglaise : traductions à fournir.
