-- =============================================================================
-- Mon Bijou Macaron — données initiales
-- IMPORTANT : aucune donnée de cette migration n'est publiée.
-- Les références proviennent d'extraits publics de plateformes tierces
-- (voir docs/rapport-instagram.md). Elles sont enregistrées en brouillon,
-- sans prix public, avec le statut « source_tierce » ou « a_valider ».
-- =============================================================================

insert into public.roles (key, label, description, permissions) values
  ('admin', 'Administrateur', 'Accès complet : contenus, paramètres, comptes, suppression, journal.',
   '{"content": true, "delete": true, "settings": true, "users": true, "audit": true, "inquiries": true}'),
  ('editor', 'Éditeur', 'Gère les contenus, les médias et les demandes clients. Ne peut ni supprimer d''entités principales ni modifier les paramètres.',
   '{"content": true, "delete": false, "settings": false, "users": false, "audit": false, "inquiries": true}')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Paramètres
-- ---------------------------------------------------------------------------
insert into public.site_settings (key, is_public, description, value) values
  ('identity', true, 'Identité de la marque',
   '{"brand_name": "Mon Bijou Macaron", "baseline": "Maison de macarons — Tunisie", "logo_media_id": null, "logo_dark_media_id": null, "favicon_media_id": null, "logo_is_official": false}'),
  ('contact', true, 'Coordonnées publiées (uniquement des informations vérifiées)',
   '{"phone": "", "whatsapp": "", "whatsapp_message": "Bonjour Mon Bijou Macaron, je souhaite me renseigner sur : {produit}", "email": "", "instagram_url": "https://www.instagram.com/mon.bijou.macaron/", "facebook_url": "", "tiktok_url": "", "address": ""}'),
  ('ordering', true, 'Modalités de contact et de commande',
   '{"mode": "contact", "summary": "", "delivery_info": "", "pickup_info": "", "show_prices": true}'),
  ('features', true, 'Fonctionnalités activées (prestations à confirmer par les propriétaires)',
   '{"box_builder": false, "events": false, "corporate": false, "instagram_gallery": true, "whatsapp_button": false, "quote_upload": true, "story_page": false, "announcement_bar": true}'),
  ('seo', true, 'Référencement',
   '{"default_title": "Mon Bijou Macaron — Macarons en Tunisie", "title_template": "%s · Mon Bijou Macaron", "default_description": "Mon Bijou Macaron, maison de macarons en Tunisie : découvrez nos créations, nos coffrets et nos points de vente.", "og_media_id": null, "google_site_verification": ""}'),
  ('legal', true, 'Mentions légales (à compléter par les propriétaires)',
   '{"company_name": "", "legal_form": "", "tax_id": "", "registry": "", "address": "", "publisher": "", "email": "", "host": "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis", "data_host": "Supabase (région à préciser)", "published": false}'),
  ('theme', true, 'Couleurs autorisées du site — palette PROVISOIRE tant que la charte officielle n''est pas fournie',
   '{"is_official": false, "cream": "#FBF6EF", "ivory": "#FFFDF9", "powder": "#E9C4C4", "rose": "#B86F7C", "pistachio": "#B9C7A1", "cocoa": "#3B2621", "champagne": "#C9A86A"}'),
  ('story', true, 'Page « Notre histoire » (texte fourni par les propriétaires uniquement)',
   '{"title": "Notre histoire", "intro": "", "body": "", "media_id": null, "published": false}'),
  ('locales', true, 'Langues',
   '{"default": "fr", "enabled": ["fr"], "available": ["fr", "ar", "en"]}'),
  ('instagram_api', false, 'Intégration officielle Instagram (Graph API) — configuration',
   '{"enabled": false, "ig_user_id": "", "note": "Le jeton d''accès se configure dans la variable d''environnement INSTAGRAM_ACCESS_TOKEN, jamais ici."}'),
  ('data_review', false, 'Informations relevées à valider (non publiques)',
   '{"sources": ["Extraits moteur de recherche du profil Instagram @mon.bijou.macaron", "Page Facebook mon.bijou.macaron (extrait)", "Annuaires : plurielle.tn, wanderboat.ai, emploitunisie.com", "Plateformes : Glovo, Yassir, resaprivee.com, intishop.tn, founa.com"], "phone_candidates": ["+216 94 306 482 (Facebook, annuaires, cité dans le brief)", "+216 55 663 322 (cité dans le brief pour La Marsa)"], "website_mentioned": "monbijoumacaron.com (mentionné par un annuaire — statut inconnu)"}')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Sections de la page d'accueil (textes éditoriaux proposés, modifiables)
-- ---------------------------------------------------------------------------
insert into public.homepage_sections (key, label, sort_order, is_visible, eyebrow, title, subtitle, body, cta_label, cta_href, cta2_label, cta2_href, settings) values
  ('hero', 'Bannière principale', 10, true, 'Maison de macarons · Tunisie', 'Chaque macaron, un petit bijou.',
   'Des créations précieuses, des instants gourmands.', null,
   'Découvrir nos créations', '/catalogue', 'Explorer nos coffrets', '/coffrets', '{"slogan_validated": false}'),
  ('univers', 'Découvrez nos univers', 20, true, 'Nos univers', 'Découvrez nos univers', null, null, null, null, null, null, '{}'),
  ('selection', 'Notre sélection gourmande', 30, true, 'Sélection', 'Notre sélection gourmande', 'Les créations choisies par la maison.', null, 'Voir tout le catalogue', '/catalogue', null, null, '{"limit": 8}'),
  ('saveurs', 'La palette des saveurs', 40, true, 'Signature', 'La palette des saveurs', 'Une couleur, une saveur, une émotion.', null, 'Toutes les saveurs', '/saveurs', null, null, '{}'),
  ('art_offrir', 'L''art d''offrir', 50, true, 'Coffrets cadeaux', 'L''art d''offrir', 'Un écrin pour chaque attention.', null, 'Explorer nos coffrets', '/coffrets', null, null, '{}'),
  ('collections', 'Collections exclusives', 60, true, 'Éditions limitées', 'Collections exclusives', null, null, 'Toutes les collections', '/collections', null, null, '{}'),
  ('savoir_faire', 'Notre savoir-faire', 70, false, 'Savoir-faire', 'Notre savoir-faire', null,
   'Section à rédiger avec les propriétaires : aucune histoire, date, récompense ou promesse sur les ingrédients n''est publiée sans validation.', null, null, null, null, '{}'),
  ('evenements', 'Événements', 80, true, 'Sur mesure', 'Vos événements', 'Pyramides, coffrets personnalisés, cadeaux invités.', null, 'Demander un devis', '/evenements#devis', null, null, '{}'),
  ('instagram', 'Instagram', 90, true, '@mon.bijou.macaron', 'Suivez-nous sur Instagram', 'Nouveautés, collections et coulisses, chaque jour.', null, 'Voir le compte Instagram', 'https://www.instagram.com/mon.bijou.macaron/', null, null, '{"limit": 8}'),
  ('boutiques', 'Nos boutiques', 100, true, 'Venir nous voir', 'Nos boutiques', null, null, 'Toutes nos adresses', '/boutiques', null, null, '{}')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Occasions (toutes inactives tant que la marque ne les a pas confirmées)
-- ---------------------------------------------------------------------------
insert into public.occasions (slug, name, sort_order, is_active) values
  ('anniversaires', 'Anniversaires', 10, false),
  ('mariages', 'Mariages', 20, false),
  ('fiancailles', 'Fiançailles', 30, false),
  ('naissances', 'Naissances', 40, false),
  ('saint-valentin', 'Saint-Valentin', 50, false),
  ('fete-des-meres', 'Fête des Mères', 60, false),
  ('ramadan', 'Ramadan', 70, false),
  ('aid', 'Aïd', 80, false),
  ('cadeaux-professionnels', 'Cadeaux professionnels', 90, false),
  ('fetes-de-fin-d-annee', 'Fêtes de fin d''année', 100, false)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Catégories proposées (brouillons — à confirmer)
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name, description, sort_order, status) values
  ('coffrets', 'Coffrets de macarons', 'Proposition de catégorie à valider.', 10, 'draft'),
  ('box-enfants', 'Box enfants', 'Proposition de catégorie à valider (références « Box Kids » sur une plateforme de livraison).', 20, 'draft'),
  ('macarons-glaces', 'Macarons glacés', 'Proposition de catégorie à valider (référence « ice macarons » sur une plateforme de livraison).', 30, 'draft')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, is_seasonal, status, verification, sort_order) values
  ('fin-d-annee', 'Fin d''année', 'Collection saisonnière repérée sur une plateforme tierce (« Coffret de fin d''année 40 macarons »). Dates et contenu à confirmer.', true, 'draft', 'source_tierce', 10)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Références relevées sur des plateformes tierces — BROUILLONS, SANS PRIX PUBLIC
-- Les prix observés sont consignés en note interne uniquement.
-- ---------------------------------------------------------------------------
with c as (select id, slug from public.categories)
insert into public.products (slug, name, short_description, category_id, product_type, lifecycle, availability, status, verification, piece_count, format, source_url, internal_notes)
values
  ('coffret-6-macarons', 'Coffret de 6 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'actuel', 'disponible', 'draft', 'source_tierce', 6, 'Coffret 6 pièces',
   'https://resaprivee.com/fr/saveurs-et-terroir/352-coffret-de-6-macarons-by-mon-bijou-macaron.html',
   'Nom provisoire — À VALIDER. Vu sur resaprivee.com (18,000 DT, retrait boutique Ariana) et dans le menu Yassir. Prix tiers NON publiés : confirmer le prix boutique.'),
  ('coffret-9-macarons', 'Coffret de 9 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'actuel', 'disponible', 'draft', 'source_tierce', 9, 'Coffret 9 pièces',
   'https://glovoapp.com/tn/en/tunis/mon-bijou-macaron-tie/',
   'Nom provisoire — À VALIDER. Vu sur Glovo (28,000 DT, prix plateforme pouvant inclure une marge). Prix NON publié.'),
  ('coffret-12-macarons', 'Coffret de 12 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'actuel', 'disponible', 'draft', 'source_tierce', 12, 'Coffret 12 pièces',
   'https://resaprivee.com/fr/saveurs-et-terroir/355-coffret-de-12-macarons-by-mon-bijou-macaron.html',
   'Nom provisoire — À VALIDER. Vu sur resaprivee.com (43,000 DT) et dans le menu Yassir. Prix NON publié.'),
  ('coffret-20-macarons', 'Coffret de 20 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'actuel', 'disponible', 'draft', 'source_tierce', 20, 'Coffret 20 pièces',
   'https://delivery.yassir.com/fr/restaurants/68c40f04642d7e383774494a/Mon-Bijou-Macaron',
   'Nom provisoire — À VALIDER. Mentionné dans le menu Yassir (prix non relevé).'),
  ('coffret-24-macarons', 'Coffret de 24 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'actuel', 'disponible', 'draft', 'source_tierce', 24, 'Coffret 24 pièces',
   'https://glovoapp.com/tn/en/tunis/mon-bijou-macaron-tie/',
   'Nom provisoire — À VALIDER. Glovo : 58,000 DT ; founa.com : 38,000 DT (incohérence entre sources). Menu Yassir. Prix NON publié.'),
  ('coffret-30-macarons', 'Coffret de 30 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'actuel', 'disponible', 'draft', 'source_tierce', 30, 'Coffret 30 pièces',
   'https://delivery.yassir.com/fr/restaurants/68c40f04642d7e383774494a/Mon-Bijou-Macaron',
   'Nom provisoire — À VALIDER. Yassir : 66,000 DT. Prix NON publié.'),
  ('coffret-fin-d-annee-40-macarons', 'Coffret de fin d''année — 40 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'saisonnier', 'saisonnier', 'draft', 'source_tierce', 40, 'Coffret 40 pièces',
   'https://resaprivee.com/patisserie/354-coffret-de-fin-d-annee-40-macarons-by-mon-bijou-macaron.html',
   'Nom provisoire — À VALIDER. resaprivee.com : 65,000 DT, coffret de fin d''année, retrait boutique Ariana. Saison/année à confirmer.'),
  ('macarons-1-kg', '1 kg de macarons', null, (select id from c where slug = 'coffrets'), 'assortiment', 'actuel', 'disponible', 'draft', 'source_tierce', 65, '1 kg (environ 65 pièces selon la source)',
   'https://intishop.tn/macarons/1918-1-kg-de-macarons.html',
   'Nom provisoire — À VALIDER. intishop.tn : 78,000 DT, « 65 pièces ». Grammage et nombre de pièces à confirmer.'),
  ('coffret-55-macarons', 'Coffret de 55 macarons', null, (select id from c where slug = 'coffrets'), 'coffret', 'actuel', 'disponible', 'draft', 'a_valider', 55, 'Coffret 55 pièces',
   'https://intishop.tn/',
   'Référence INCERTAINE (résumé de moteur de recherche citant intishop.tn, 65,000 DT). À confirmer ou supprimer.'),
  ('box-kids', 'Box Kids', null, (select id from c where slug = 'box-enfants'), 'coffret', 'actuel', 'disponible', 'draft', 'source_tierce', null, null,
   'https://delivery.yassir.com/fr/restaurants/68c40f04642d7e383774494a/Mon-Bijou-Macaron',
   'Nom repris d''un menu Yassir (13,000 DT). Contenu inconnu. À VALIDER.'),
  ('box-surprise-enfants', 'Box surprise enfants', null, (select id from c where slug = 'box-enfants'), 'coffret', 'actuel', 'disponible', 'draft', 'a_valider', null, null,
   'https://delivery.yassir.com/fr/restaurants/68c40f04642d7e383774494a/Mon-Bijou-Macaron',
   'Nom DESCRIPTIF PROVISOIRE (« boxes surprise » enfants, Yassir, 16,000 DT). Nom exact et contenu à valider.'),
  ('macaron-glace', 'Macaron glacé', null, (select id from c where slug = 'macarons-glaces'), 'macaron', 'actuel', 'disponible', 'draft', 'a_valider', 1, null,
   'https://delivery.yassir.com/fr/restaurants/68c40f04642d7e383774494a/Mon-Bijou-Macaron',
   'Nom DESCRIPTIF PROVISOIRE (« ice macarons », Yassir, 8,500 DT). Saveurs et format à valider.')
on conflict (slug) do nothing;

insert into public.product_collections (product_id, collection_id)
select p.id, col.id from public.products p, public.collections col
where p.slug = 'coffret-fin-d-annee-40-macarons' and col.slug = 'fin-d-annee'
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Points de vente relevés (brouillons — informations contradictoires à trancher)
-- ---------------------------------------------------------------------------
insert into public.stores (slug, name, kind, address_line, city, postal_code, phone, opening_hours, status, verification, sort_order, internal_notes) values
  ('el-menzah-5', 'Boutique El Menzah 5', 'boutique', '02 bis, rue de la Liberté', 'Ariana', '2091', '+216 94 306 482',
   '[{"days": "Tous les jours", "hours": "10h – 20h"}]', 'draft', 'source_tierce', 10,
   'Bio Instagram (extrait moteur de recherche) : « Menzah 5, tous les jours 10h–20h ». Annuaires : « 02 bis rue de la Liberté, Ariana 2091 », tél. 94 306 482. Le brief indique « El Menzah, rue de la Liberté, +216 94 306 482 ». Une plateforme affichait la boutique « fermée » : vérifier que l''adresse est toujours active, ajouter la position GPS et une photo.'),
  ('la-marsa', 'La Marsa', 'corner', null, 'La Marsa', null, null,
   '[{"days": "Tous les jours (à confirmer)", "hours": "10h – 19h30"}]', 'draft', 'a_valider', 20,
   'CONTRADICTION À TRANCHER : la bio Instagram (extrait) mentionne un point de vente « Monoprix Zéphyr, La Marsa, 10h–19h30 ». Le brief mentionne « 25, rue des Fleurs, La Marsa, +216 55 663 322 ». Ces deux informations peuvent correspondre à deux lieux différents ou à une adresse ancienne.')
on conflict (slug) do nothing;
