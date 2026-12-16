-- =============================================================================
-- Mon Bijou Macaron — visibilité publique, Row Level Security, RPC, stockage
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Règles de visibilité publique (une seule source de vérité)
-- ---------------------------------------------------------------------------
create or replace function public.is_product_public(p public.products) returns boolean
language sql stable as $$
  select p.status = 'published'
     and p.verification = 'verifie'
     and (p.publish_at is null or p.publish_at <= now())
     and (p.unpublish_at is null or p.unpublish_at > now())
$$;

create or replace function public.product_is_public(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.products p where p.id = p_id and public.is_product_public(p))
$$;

create or replace function public.is_collection_public(c public.collections) returns boolean
language sql stable as $$
  select c.status = 'published'
     and c.verification = 'verifie'
     and (c.starts_at is null or c.starts_at <= now())
     and (c.ends_at is null or c.ends_at > now())
$$;

create or replace function public.gift_box_is_public(b_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.gift_boxes b where b.id = b_id and b.status = 'published' and b.verification = 'verifie')
$$;

-- ---------------------------------------------------------------------------
-- Activation RLS
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'roles', 'profiles', 'media', 'categories', 'collections', 'occasions', 'flavors', 'products',
    'product_variants', 'product_images', 'product_flavors', 'product_collections', 'product_occasions',
    'gift_boxes', 'gift_box_options', 'gift_box_flavors', 'instagram_posts', 'homepage_sections',
    'banners', 'stores', 'quote_requests', 'contact_messages', 'site_settings', 'audit_logs', 'rate_limits'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Lecture publique (visiteurs anonymes et connectés)
-- ---------------------------------------------------------------------------
create policy "public read published products" on public.products
  for select using (public.is_product_public(products));
create policy "public read variants of public products" on public.product_variants
  for select using (public.product_is_public(product_id));
create policy "public read images of public products" on public.product_images
  for select using (public.product_is_public(product_id));
create policy "public read flavors of public products" on public.product_flavors
  for select using (public.product_is_public(product_id));
create policy "public read collections of public products" on public.product_collections
  for select using (public.product_is_public(product_id));
create policy "public read occasions of public products" on public.product_occasions
  for select using (public.product_is_public(product_id));

create policy "public read published categories" on public.categories
  for select using (status = 'published');
create policy "public read live collections" on public.collections
  for select using (public.is_collection_public(collections));
create policy "public read supported occasions" on public.occasions
  for select using (is_active);
create policy "public read published flavors" on public.flavors
  for select using (status = 'published' and verification = 'verifie');

create policy "public read published boxes" on public.gift_boxes
  for select using (status = 'published' and verification = 'verifie');
create policy "public read options of public boxes" on public.gift_box_options
  for select using (public.gift_box_is_public(gift_box_id));
create policy "public read flavors of public boxes" on public.gift_box_flavors
  for select using (public.gift_box_is_public(gift_box_id));

create policy "public read authorised media" on public.media
  for select using (rights_status = 'autorise');
create policy "public read gallery posts" on public.instagram_posts
  for select using (show_in_gallery and rights_status = 'autorise');
create policy "public read visible sections" on public.homepage_sections
  for select using (is_visible);
create policy "public read live banners" on public.banners
  for select using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy "public read published stores" on public.stores
  for select using (status = 'published' and verification = 'verifie');
create policy "public read public settings" on public.site_settings
  for select using (is_public);

-- ---------------------------------------------------------------------------
-- Équipe (administrateurs et éditeurs) : lecture complète, écriture du contenu
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'media', 'categories', 'collections', 'occasions', 'flavors', 'products', 'product_variants',
    'product_images', 'product_flavors', 'product_collections', 'product_occasions', 'gift_boxes',
    'gift_box_options', 'gift_box_flavors', 'instagram_posts', 'homepage_sections', 'banners', 'stores'
  ] loop
    execute format('create policy "staff read %1$s" on public.%1$I for select to authenticated using (public.is_staff())', t);
    execute format('create policy "staff insert %1$s" on public.%1$I for insert to authenticated with check (public.is_staff())', t);
    execute format('create policy "staff update %1$s" on public.%1$I for update to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Suppression : liaisons par l'équipe, entités principales par les administrateurs uniquement
do $$
declare t text;
begin
  foreach t in array array['product_variants', 'product_images', 'product_flavors', 'product_collections',
    'product_occasions', 'gift_box_options', 'gift_box_flavors', 'instagram_posts', 'banners', 'media'] loop
    execute format('create policy "staff delete %1$s" on public.%1$I for delete to authenticated using (public.is_staff())', t);
  end loop;
  foreach t in array array['categories', 'collections', 'occasions', 'flavors', 'products', 'gift_boxes', 'stores', 'homepage_sections'] loop
    execute format('create policy "admin delete %1$s" on public.%1$I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- Demandes clients : aucune lecture publique, traitement par l'équipe
create policy "staff read quotes" on public.quote_requests for select to authenticated using (public.is_staff());
create policy "staff update quotes" on public.quote_requests for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admin delete quotes" on public.quote_requests for delete to authenticated using (public.is_admin());
create policy "staff read messages" on public.contact_messages for select to authenticated using (public.is_staff());
create policy "staff update messages" on public.contact_messages for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admin delete messages" on public.contact_messages for delete to authenticated using (public.is_admin());

-- Paramètres : lecture équipe, écriture administrateurs
create policy "staff read settings" on public.site_settings for select to authenticated using (public.is_staff());
create policy "admin write settings" on public.site_settings for insert to authenticated with check (public.is_admin());
create policy "admin update settings" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Rôles et profils
create policy "staff read roles" on public.roles for select to authenticated using (public.is_staff());
create policy "self read profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "admin update profiles" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Un utilisateur peut modifier son nom, jamais son rôle ni son activation
create or replace function public.update_own_profile(p_full_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non authentifié'; end if;
  update public.profiles set full_name = nullif(trim(p_full_name), '') where id = auth.uid();
end $$;

-- Empêche un administrateur de se retirer ses propres droits (verrouillage)
create or replace function public.protect_last_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'admin' and old.is_active and (new.role <> 'admin' or not new.is_active) then
    if (select count(*) from public.profiles where role = 'admin' and is_active and id <> old.id) = 0 then
      raise exception 'Impossible : il doit rester au moins un administrateur actif.';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_protect_last_admin before update on public.profiles
  for each row execute function public.protect_last_admin();

-- Journal : lecture administrateurs, écriture uniquement par trigger
create policy "admin read audit" on public.audit_logs for select to authenticated using (public.is_admin());

-- rate_limits : aucun accès direct (uniquement via fonctions security definer)

-- ---------------------------------------------------------------------------
-- Soumissions publiques (formulaires) — via RPC avec limitation de débit
-- ---------------------------------------------------------------------------
create or replace function public.hit_rate_limit(p_bucket text, p_max int, p_window interval) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window)) * extract(epoch from p_window));
  v_hits int;
begin
  insert into public.rate_limits (bucket, window_start, hits) values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  delete from public.rate_limits where window_start < now() - interval '2 days';
  return v_hits <= p_max;
end $$;
revoke all on function public.hit_rate_limit(text, int, interval) from public, anon, authenticated;

create or replace function public.submit_contact_message(
  p_full_name text, p_email text, p_phone text, p_subject text, p_message text,
  p_product_id uuid, p_source_page text, p_consent boolean, p_ip_hash text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not coalesce(p_consent, false) then raise exception 'consentement requis'; end if;
  if not public.hit_rate_limit('contact:' || coalesce(p_ip_hash, 'anon'), 5, interval '1 hour') then
    raise exception 'trop de demandes' using errcode = 'P0429';
  end if;
  if not public.hit_rate_limit('contact:global', 200, interval '1 hour') then
    raise exception 'trop de demandes' using errcode = 'P0429';
  end if;
  insert into public.contact_messages (full_name, email, phone, subject, message, product_id, source_page, consent, ip_hash)
  values (trim(p_full_name), nullif(trim(p_email), ''), nullif(trim(p_phone), ''), nullif(trim(p_subject), ''), trim(p_message),
          case when public.product_is_public(p_product_id) then p_product_id end, left(p_source_page, 300), true, p_ip_hash)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.submit_quote_request(p jsonb, p_ip_hash text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_product uuid;
begin
  if not coalesce((p ->> 'consent')::boolean, false) then raise exception 'consentement requis'; end if;
  if not public.hit_rate_limit('quote:' || coalesce(p_ip_hash, 'anon'), 5, interval '1 hour') then
    raise exception 'trop de demandes' using errcode = 'P0429';
  end if;
  if not public.hit_rate_limit('quote:global', 200, interval '1 hour') then
    raise exception 'trop de demandes' using errcode = 'P0429';
  end if;
  v_product := nullif(p ->> 'product_id', '')::uuid;
  insert into public.quote_requests (
    request_type, full_name, company, phone, email, event_type, event_date, guest_count, quantity,
    products_wanted, budget, colors, customization, message, inspiration_path, payload, product_id,
    source_page, consent, ip_hash
  ) values (
    coalesce(nullif(p ->> 'request_type', ''), 'autre'),
    trim(p ->> 'full_name'),
    nullif(trim(p ->> 'company'), ''),
    trim(p ->> 'phone'),
    nullif(trim(p ->> 'email'), ''),
    nullif(trim(p ->> 'event_type'), ''),
    nullif(p ->> 'event_date', '')::date,
    nullif(p ->> 'guest_count', '')::int,
    nullif(p ->> 'quantity', '')::int,
    nullif(trim(p ->> 'products_wanted'), ''),
    nullif(trim(p ->> 'budget'), ''),
    nullif(trim(p ->> 'colors'), ''),
    nullif(trim(p ->> 'customization'), ''),
    nullif(trim(p ->> 'message'), ''),
    -- seul un chemin du dossier privé des demandes est accepté
    case when (p ->> 'inspiration_path') ~ '^inspirations/[0-9a-f-]{36}\.(webp|jpg|png)$' then p ->> 'inspiration_path' end,
    coalesce(p -> 'payload', '{}'::jsonb),
    case when public.product_is_public(v_product) then v_product end,
    left(p ->> 'source_page', 300),
    true,
    p_ip_hash
  ) returning id into v_id;
  return v_id;
end $$;

revoke all on function public.submit_contact_message(text, text, text, text, text, uuid, text, boolean, text) from public;
revoke all on function public.submit_quote_request(jsonb, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text, uuid, text, boolean, text) to anon, authenticated;
grant execute on function public.submit_quote_request(jsonb, text) to anon, authenticated;
grant execute on function public.update_own_profile(text) to authenticated;

-- Statistiques du tableau de bord (réservé à l'équipe)
create or replace function public.dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'accès refusé'; end if;
  return jsonb_build_object(
    'products', (select count(*) from products),
    'products_published', (select count(*) from products where status = 'published'),
    'products_draft', (select count(*) from products where status = 'draft'),
    'products_unavailable', (select count(*) from products where availability = 'indisponible'),
    'products_to_validate', (select count(*) from products where verification in ('a_valider', 'source_tierce')),
    'categories', (select count(*) from categories),
    'collections', (select count(*) from collections),
    'flavors', (select count(*) from flavors),
    'quotes_total', (select count(*) from quote_requests),
    'quotes_new', (select count(*) from quote_requests where status = 'nouveau'),
    'messages_total', (select count(*) from contact_messages),
    'messages_new', (select count(*) from contact_messages where status = 'nouveau'),
    'media', (select count(*) from media),
    'instagram_to_process', (select count(*) from instagram_posts where processing_status = 'a_traiter')
  );
end $$;
grant execute on function public.dashboard_stats() to authenticated;

-- ---------------------------------------------------------------------------
-- Privilèges de base (Supabase accorde déjà ces droits ; explicites pour clarté)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
revoke all on public.rate_limits from anon, authenticated;
revoke insert, update, delete on public.audit_logs from authenticated;

-- ---------------------------------------------------------------------------
-- Stockage
--  * media     : public en lecture, écriture équipe (photos, vidéos, logo)
--  * demandes  : privé (images d'inspiration jointes aux demandes de devis)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 52428800, array['image/webp', 'image/avif', 'image/jpeg', 'image/png', 'image/svg+xml', 'video/mp4', 'video/webm']),
  ('demandes', 'demandes', false, 8388608, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media staff insert" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_staff());
create policy "media staff update" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_staff());
create policy "media staff delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_staff());
create policy "demandes staff read" on storage.objects for select to authenticated using (bucket_id = 'demandes' and public.is_staff());
create policy "demandes admin delete" on storage.objects for delete to authenticated using (bucket_id = 'demandes' and public.is_admin());
-- L'insertion dans « demandes » se fait uniquement côté serveur (clé service), après validation.
