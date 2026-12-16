-- Tests de sécurité et de règles métier. Chaque bloc lève une exception en cas d'échec.
\set QUIET on
create or replace function pg_temp.assert(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'ÉCHEC : %', msg; end if;
  raise notice 'OK  %', msg;
end $$;

-- Comptes de test
insert into auth.users (id, email, raw_app_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local', '{"mbm_role":"admin","mbm_active":true}'),
  ('00000000-0000-0000-0000-00000000000e', 'editeur@test.local', '{}'),
  ('00000000-0000-0000-0000-00000000000f', 'inconnu@test.local', '{}');
update public.profiles set is_active = true where email = 'editeur@test.local';

select pg_temp.assert((select role = 'admin' and is_active from public.profiles where email = 'admin@test.local'), 'profil admin créé via app_metadata');
select pg_temp.assert((select not is_active from public.profiles where email = 'inconnu@test.local'), 'nouveau compte inactif par défaut');

-- Règle : impossible de publier une donnée non vérifiée
do $$ begin
  begin
    update public.products set status = 'published' where slug = 'coffret-6-macarons';
    raise exception 'ÉCHEC : publication non vérifiée acceptée';
  exception when check_violation then raise notice 'OK  publication refusée tant que verification <> verifie';
  end;
end $$;

-- Aucun contenu publié après l'amorçage
select pg_temp.assert((select count(*) from public.products where status = 'published') = 0, 'aucun produit publié par l''amorçage');
select pg_temp.assert((select count(*) from public.stores where status = 'published') = 0, 'aucune boutique publiée par l''amorçage');

-- Préparation : un produit vérifié publié, un programmé, un expiré
update public.products set verification = 'verifie', status = 'published', price_millimes = 18000 where slug = 'coffret-6-macarons';
update public.products set verification = 'verifie', status = 'published', publish_at = now() + interval '1 day' where slug = 'coffret-12-macarons';
update public.products set verification = 'verifie', status = 'published', unpublish_at = now() - interval '1 hour', publish_at = now() - interval '2 days' where slug = 'coffret-24-macarons';
select pg_temp.assert((select published_at is not null from public.products where slug = 'coffret-6-macarons'), 'published_at renseigné automatiquement');
select pg_temp.assert((select count(*) from public.audit_logs where table_name = 'products' and action = 'update') >= 3, 'journal des modifications alimenté');

-- ---------------------------------------------------------------- visiteur anonyme
begin;
set local role anon;
select set_config('request.jwt.claims', '{}', true);
select pg_temp.assert((select count(*) from public.products) = 1, 'anon : seul le produit publié, vérifié et dans sa fenêtre est visible');
select pg_temp.assert((select count(*) from public.stores) = 0, 'anon : boutiques en brouillon invisibles');
select pg_temp.assert((select count(*) from public.quote_requests) = 0, 'anon : aucune demande lisible');
select pg_temp.assert((select count(*) from public.audit_logs) = 0, 'anon : journal illisible');
select pg_temp.assert((select count(*) from public.site_settings where key = 'data_review') = 0, 'anon : paramètres privés illisibles');
select pg_temp.assert((select count(*) from public.site_settings where key = 'identity') = 1, 'anon : paramètres publics lisibles');
select pg_temp.assert((select count(*) from public.occasions) = 0, 'anon : occasions non confirmées invisibles');
select pg_temp.assert((select count(*) from public.categories) = 0, 'anon : catégories brouillon invisibles');
do $$ begin
  begin
    insert into public.products (slug, name) values ('pirate', 'Pirate');
    raise exception 'ÉCHEC : anon a pu créer un produit';
  exception when insufficient_privilege then raise notice 'OK  anon : création de produit refusée';
  end;
end $$;
do $$ begin
  begin
    update public.products set price_millimes = 1 where slug = 'coffret-6-macarons';
    raise exception 'ÉCHEC : anon a modifié un prix';
  exception when insufficient_privilege then raise notice 'OK  anon : modification de prix refusée';
  end;
end $$;
do $$ begin
  begin
    insert into public.contact_messages (full_name, phone, message, consent) values ('Spam', '000000', 'hello world', true);
    raise exception 'ÉCHEC : insertion directe acceptée';
  exception when insufficient_privilege then raise notice 'OK  anon : insertion directe dans contact_messages refusée';
  end;
end $$;
select pg_temp.assert(public.submit_contact_message('Client Test', 'client@test.tn', '+216 20 000 000', 'Question', 'Bonjour, une question sur vos coffrets.', null, '/contact', true, 'iphash1') is not null, 'anon : message de contact enregistré via RPC');
select pg_temp.assert(public.submit_quote_request('{"request_type":"evenement","full_name":"Client Devis","phone":"+216 20 000 001","email":"devis@test.tn","event_date":"2027-06-01","guest_count":"120","consent":true,"inspiration_path":"../../etc/passwd"}'::jsonb, 'iphash2') is not null, 'anon : demande de devis enregistrée via RPC');
do $$ begin
  begin
    perform public.submit_contact_message('X Y', 'a@b.tn', null, null, 'Message sans consentement', null, '/', false, 'iphash3');
    raise exception 'ÉCHEC : consentement non exigé';
  exception when raise_exception then raise notice 'OK  consentement exigé';
  end;
end $$;
do $$ declare i int; begin
  for i in 1..4 loop perform public.submit_contact_message('Flood', 'f@f.tn', null, null, 'Message répété numéro ' || i, null, '/', true, 'iphash1'); end loop;
  begin
    perform public.submit_contact_message('Flood', 'f@f.tn', null, null, 'Message de trop', null, '/', true, 'iphash1');
    raise exception 'ÉCHEC : limitation de débit inactive';
  exception when sqlstate 'P0429' then raise notice 'OK  limitation de débit (5/heure) active';
  end;
end $$;
commit;

select pg_temp.assert((select inspiration_path is null from public.quote_requests where full_name = 'Client Devis'), 'chemin d''image d''inspiration malveillant ignoré');

-- ---------------------------------------------------------------- compte inactif
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000f"}', true);
select pg_temp.assert(not public.is_staff(), 'compte inactif : pas membre de l''équipe');
select pg_temp.assert((select count(*) from public.products) = 1, 'compte inactif : ne voit que le public');
select pg_temp.assert((select count(*) from public.contact_messages) = 0, 'compte inactif : aucune demande');
commit;

-- ---------------------------------------------------------------- éditeur
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e"}', true);
select pg_temp.assert(public.is_staff() and not public.is_admin(), 'éditeur : équipe sans droits admin');
select pg_temp.assert((select count(*) from public.products) = 12, 'éditeur : voit tous les produits (brouillons compris)');
select pg_temp.assert((select count(*) from public.contact_messages) >= 1, 'éditeur : voit les messages');
insert into public.categories (slug, name, status) values ('test-editeur', 'Test éditeur', 'published');
update public.products set price_millimes = 19000 where slug = 'coffret-6-macarons';
select pg_temp.assert((select price_millimes = 19000 from public.products where slug = 'coffret-6-macarons'), 'éditeur : modification de prix');
do $$ declare n int; begin
  delete from public.products where slug = 'coffret-9-macarons';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ÉCHEC : éditeur a supprimé un produit'; end if;
  raise notice 'OK  éditeur : suppression de produit refusée (archivage possible)';
end $$;
do $$ declare n int; begin
  update public.site_settings set value = '{}' where key = 'contact';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ÉCHEC : éditeur a modifié les paramètres'; end if;
  raise notice 'OK  éditeur : paramètres non modifiables';
end $$;
do $$ declare n int; begin
  update public.profiles set role = 'admin' where id = auth.uid();
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ÉCHEC : élévation de privilèges'; end if;
  raise notice 'OK  éditeur : ne peut pas s''attribuer le rôle admin';
end $$;
select pg_temp.assert((select count(*) from public.audit_logs) = 0, 'éditeur : journal réservé aux admins');
select pg_temp.assert((public.dashboard_stats() ->> 'products')::int = 12, 'éditeur : statistiques du tableau de bord');
commit;

select pg_temp.assert((select actor_email = 'editeur@test.local' from public.audit_logs where table_name = 'categories' and action = 'insert' order by id desc limit 1), 'journal : auteur de la modification enregistré');

-- ---------------------------------------------------------------- administrateur
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', true);
select pg_temp.assert(public.is_admin(), 'admin : reconnu');
update public.site_settings set value = value || '{"phone":"+216 00 000 000"}' where key = 'contact';
select pg_temp.assert((select value ->> 'phone' = '+216 00 000 000' from public.site_settings where key = 'contact'), 'admin : paramètres modifiables');
delete from public.categories where slug = 'test-editeur';
select pg_temp.assert(not exists (select 1 from public.categories where slug = 'test-editeur'), 'admin : suppression possible');
select pg_temp.assert((select count(*) from public.audit_logs) > 0, 'admin : journal lisible');
do $$ begin
  begin
    update public.profiles set role = 'editor' where id = auth.uid();
    raise exception 'ÉCHEC : dernier admin rétrogradé';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
    raise notice 'OK  protection du dernier administrateur';
  end;
end $$;
commit;

-- Collections programmées
update public.collections set verification = 'verifie', status = 'published', starts_at = now() + interval '3 days' where slug = 'fin-d-annee';
begin;
set local role anon;
select pg_temp.assert((select count(*) from public.collections) = 0, 'collection programmée invisible avant sa date de début');
commit;
update public.collections set starts_at = now() - interval '1 day', ends_at = now() + interval '1 day' where slug = 'fin-d-annee';
begin;
set local role anon;
select pg_temp.assert((select count(*) from public.collections) = 1, 'collection visible pendant sa période');
commit;

\echo 'Tous les tests SQL sont passés.'
