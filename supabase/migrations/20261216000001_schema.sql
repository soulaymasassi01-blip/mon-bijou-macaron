-- =============================================================================
-- Mon Bijou Macaron — schéma principal
-- Prix stockés en millimes entiers (1 DT = 1000 millimes).
-- Toute donnée publiée doit avoir le statut de vérification « verifie ».
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'editor');
create type public.publish_status as enum ('draft', 'published', 'archived');
create type public.verification_status as enum ('a_valider', 'source_tierce', 'verifie', 'rejete');
create type public.product_lifecycle as enum ('actuel', 'saisonnier', 'ancienne_creation');
create type public.availability_status as enum ('disponible', 'sur_commande', 'indisponible', 'saisonnier');
create type public.inquiry_status as enum ('nouveau', 'en_cours', 'contacte', 'devis_envoye', 'traite', 'archive');
create type public.rights_status as enum ('autorise', 'a_verifier', 'refuse');

-- ---------------------------------------------------------------------------
-- Fonctions utilitaires
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Rôles et profils
-- ---------------------------------------------------------------------------
create table public.roles (
  key public.app_role primary key,
  label text not null,
  description text,
  permissions jsonb not null default '{}'::jsonb
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.app_role not null default 'editor' references public.roles (key),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Rôle courant (null si non connecté ou compte désactivé)
create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select p.role from public.profiles p
  where p.id = auth.uid() and p.is_active
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_app_role() is not null, false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_app_role() = 'admin', false)
$$;

-- Création automatique du profil (inactif par défaut : un administrateur l'active)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    case when (new.raw_app_meta_data ->> 'mbm_role') = 'admin' then 'admin'::public.app_role else 'editor'::public.app_role end,
    coalesce((new.raw_app_meta_data ->> 'mbm_active')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Médiathèque
-- ---------------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'media',
  path text not null,
  public_url text,
  kind text not null default 'image' check (kind in ('image', 'video')),
  mime_type text not null,
  width int check (width is null or width > 0),
  height int check (height is null or height > 0),
  size_bytes int check (size_bytes is null or size_bytes >= 0),
  alt_text text not null default '',
  title text,
  folder text not null default 'divers' check (folder in
    ('logo', 'identite', 'macarons', 'coffrets', 'collections', 'evenements', 'boutiques', 'bannieres', 'videos', 'instagram', 'divers')),
  tags text[] not null default '{}',
  source_type text not null default 'proprietaire' check (source_type in ('proprietaire', 'instagram', 'photographe', 'autre')),
  source_url text,
  credit text,
  rights_status public.rights_status not null default 'a_verifier',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket, path)
);
create index media_folder_idx on public.media (folder);
create index media_created_idx on public.media (created_at desc);
create trigger media_updated_at before update on public.media
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 120),
  description text,
  cover_media_id uuid references public.media (id) on delete set null,
  sort_order int not null default 0,
  status public.publish_status not null default 'draft',
  show_in_menu boolean not null default true,
  seo_title text,
  seo_description text,
  translations jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);
create index categories_parent_idx on public.categories (parent_id);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  banner_media_id uuid references public.media (id) on delete set null,
  is_seasonal boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  status public.publish_status not null default 'draft',
  verification public.verification_status not null default 'a_valider',
  sort_order int not null default 0,
  seo_title text,
  seo_description text,
  translations jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at),
  constraint collections_published_verified check (status <> 'published' or verification = 'verifie')
);
create trigger collections_updated_at before update on public.collections
  for each row execute function public.set_updated_at();

create table public.occasions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  cover_media_id uuid references public.media (id) on delete set null,
  -- Une occasion n'apparaît publiquement que si la marque la prend réellement en charge
  is_active boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger occasions_updated_at before update on public.occasions
  for each row execute function public.set_updated_at();

create table public.flavors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  color_hex text check (color_hex is null or color_hex ~ '^#[0-9a-fA-F]{6}$'),
  media_id uuid references public.media (id) on delete set null,
  is_available boolean not null default true,
  extra_price_millimes int check (extra_price_millimes is null or extra_price_millimes >= 0),
  allergens_info text,
  allergens_verified boolean not null default false,
  status public.publish_status not null default 'draft',
  verification public.verification_status not null default 'a_valider',
  sort_order int not null default 0,
  internal_notes text,
  translations jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint flavors_published_verified check (status <> 'published' or verification = 'verifie')
);
create trigger flavors_updated_at before update on public.flavors
  for each row execute function public.set_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 160),
  short_description text,
  description text,
  category_id uuid references public.categories (id) on delete set null,
  product_type text not null default 'autre' check (product_type in ('macaron', 'coffret', 'assortiment', 'creation', 'evenementiel', 'autre')),
  lifecycle public.product_lifecycle not null default 'actuel',
  availability public.availability_status not null default 'disponible',
  status public.publish_status not null default 'draft',
  verification public.verification_status not null default 'a_valider',
  price_millimes int check (price_millimes is null or price_millimes >= 0),
  piece_count int check (piece_count is null or piece_count > 0),
  weight_grams int check (weight_grams is null or weight_grams > 0),
  format text,
  colors text[] not null default '{}',
  is_new boolean not null default false,
  is_featured boolean not null default false,
  featured_order int not null default 0,
  publish_at timestamptz,
  unpublish_at timestamptz,
  published_at timestamptz,
  source_url text,
  source_published_at date,
  seo_title text,
  seo_description text,
  translations jsonb not null default '{}'::jsonb,
  internal_notes text,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (unpublish_at is null or publish_at is null or unpublish_at > publish_at),
  constraint products_published_verified check (status <> 'published' or verification = 'verifie')
);
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status, verification);
create index products_featured_idx on public.products (is_featured, featured_order) where is_featured;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create or replace function public.products_set_published_at() returns trigger
language plpgsql as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end $$;
create trigger products_published_at before insert or update on public.products
  for each row execute function public.products_set_published_at();

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null,
  sku text unique,
  price_millimes int check (price_millimes is null or price_millimes >= 0),
  piece_count int check (piece_count is null or piece_count > 0),
  weight_grams int check (weight_grams is null or weight_grams > 0),
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_variants_product_idx on public.product_variants (product_id, sort_order);
create trigger product_variants_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  media_id uuid not null references public.media (id) on delete cascade,
  sort_order int not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, media_id)
);
create index product_images_product_idx on public.product_images (product_id, sort_order);
create unique index product_images_one_cover on public.product_images (product_id) where is_cover;

create table public.product_flavors (
  product_id uuid not null references public.products (id) on delete cascade,
  flavor_id uuid not null references public.flavors (id) on delete cascade,
  primary key (product_id, flavor_id)
);
create index product_flavors_flavor_idx on public.product_flavors (flavor_id);

create table public.product_collections (
  product_id uuid not null references public.products (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  sort_order int not null default 0,
  primary key (product_id, collection_id)
);
create index product_collections_collection_idx on public.product_collections (collection_id);

create table public.product_occasions (
  product_id uuid not null references public.products (id) on delete cascade,
  occasion_id uuid not null references public.occasions (id) on delete cascade,
  primary key (product_id, occasion_id)
);
create index product_occasions_occasion_idx on public.product_occasions (occasion_id);

-- ---------------------------------------------------------------------------
-- Coffrets (règles de composition)
-- ---------------------------------------------------------------------------
create table public.gift_boxes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  product_id uuid references public.products (id) on delete set null,
  media_id uuid references public.media (id) on delete set null,
  capacity int not null check (capacity > 0 and capacity <= 500),
  min_flavors int not null default 1 check (min_flavors >= 1),
  max_flavors int check (max_flavors is null or max_flavors >= 1),
  max_per_flavor int check (max_per_flavor is null or max_per_flavor >= 1),
  price_millimes int check (price_millimes is null or price_millimes >= 0),
  availability public.availability_status not null default 'disponible',
  allow_custom_composition boolean not null default false,
  allow_message boolean not null default false,
  message_max_length int not null default 200 check (message_max_length between 0 and 1000),
  status public.publish_status not null default 'draft',
  verification public.verification_status not null default 'a_valider',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gift_boxes_published_verified check (status <> 'published' or verification = 'verifie')
);
create trigger gift_boxes_updated_at before update on public.gift_boxes
  for each row execute function public.set_updated_at();

create table public.gift_box_options (
  id uuid primary key default gen_random_uuid(),
  gift_box_id uuid not null references public.gift_boxes (id) on delete cascade,
  kind text not null default 'autre' check (kind in ('format', 'ruban', 'emballage', 'carte', 'personnalisation', 'autre')),
  name text not null,
  price_millimes int check (price_millimes is null or price_millimes >= 0),
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index gift_box_options_box_idx on public.gift_box_options (gift_box_id, sort_order);

create table public.gift_box_flavors (
  gift_box_id uuid not null references public.gift_boxes (id) on delete cascade,
  flavor_id uuid not null references public.flavors (id) on delete cascade,
  primary key (gift_box_id, flavor_id)
);

-- ---------------------------------------------------------------------------
-- Instagram (sources éditoriales — aucune dépendance au CDN Instagram)
-- ---------------------------------------------------------------------------
create table public.instagram_posts (
  id uuid primary key default gen_random_uuid(),
  url text not null unique check (url ~ '^https://(www\.)?instagram\.com/'),
  caption text,
  posted_at date,
  media_type text not null default 'image' check (media_type in ('image', 'carrousel', 'reel', 'story')),
  media_id uuid references public.media (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  processing_status text not null default 'a_traiter' check (processing_status in ('a_traiter', 'associe', 'ignore')),
  show_in_gallery boolean not null default false,
  rights_status public.rights_status not null default 'a_verifier',
  sort_order int not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger instagram_posts_updated_at before update on public.instagram_posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Page d'accueil, bannières
-- ---------------------------------------------------------------------------
create table public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  eyebrow text,
  title text,
  subtitle text,
  body text,
  cta_label text,
  cta_href text,
  cta2_label text,
  cta2_href text,
  media_id uuid references public.media (id) on delete set null,
  video_media_id uuid references public.media (id) on delete set null,
  is_visible boolean not null default true,
  sort_order int not null default 0,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger homepage_sections_updated_at before update on public.homepage_sections
  for each row execute function public.set_updated_at();

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'annonce' check (kind in ('annonce', 'promo', 'information')),
  message text not null check (length(message) between 1 and 240),
  link_label text,
  link_href text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create trigger banners_updated_at before update on public.banners
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Boutiques
-- ---------------------------------------------------------------------------
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  kind text not null default 'boutique' check (kind in ('boutique', 'point_de_vente', 'corner')),
  address_line text,
  city text,
  postal_code text,
  phone text,
  email text,
  -- [{"days":"Lundi – Dimanche","hours":"10h – 20h"}]
  opening_hours jsonb not null default '[]'::jsonb,
  latitude numeric(9, 6) check (latitude is null or latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude is null or longitude between -180 and 180),
  google_maps_url text,
  media_id uuid references public.media (id) on delete set null,
  status public.publish_status not null default 'draft',
  verification public.verification_status not null default 'a_valider',
  sort_order int not null default 0,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stores_published_verified check (status <> 'published' or verification = 'verifie')
);
create trigger stores_updated_at before update on public.stores
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Demandes clients
-- ---------------------------------------------------------------------------
create table public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  request_type text not null default 'evenement' check (request_type in ('evenement', 'entreprise', 'personnalisation', 'coffret', 'produit', 'autre')),
  full_name text not null check (length(full_name) between 2 and 120),
  company text,
  phone text not null check (length(phone) between 6 and 30),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  event_type text,
  event_date date,
  guest_count int check (guest_count is null or guest_count between 1 and 100000),
  quantity int check (quantity is null or quantity between 1 and 1000000),
  products_wanted text,
  budget text,
  colors text,
  customization text,
  message text check (message is null or length(message) <= 5000),
  inspiration_path text,
  payload jsonb not null default '{}'::jsonb,
  product_id uuid references public.products (id) on delete set null,
  source_page text,
  consent boolean not null default false,
  status public.inquiry_status not null default 'nouveau',
  internal_notes text,
  assigned_to uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quote_requests_status_idx on public.quote_requests (status, created_at desc);
create trigger quote_requests_updated_at before update on public.quote_requests
  for each row execute function public.set_updated_at();

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(full_name) between 2 and 120),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text,
  subject text,
  message text not null check (length(message) between 5 and 5000),
  product_id uuid references public.products (id) on delete set null,
  source_page text,
  consent boolean not null default false,
  status public.inquiry_status not null default 'nouveau',
  internal_notes text,
  handled_at timestamptz,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);
create index contact_messages_status_idx on public.contact_messages (status, created_at desc);
create trigger contact_messages_updated_at before update on public.contact_messages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Paramètres, journal, anti-spam
-- ---------------------------------------------------------------------------
create table public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_email text,
  action text not null,
  table_name text not null,
  record_id text,
  changes jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_record_idx on public.audit_logs (table_name, record_id);

create table public.rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (bucket, window_start)
);

-- ---------------------------------------------------------------------------
-- Journal automatique des modifications
-- ---------------------------------------------------------------------------
create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_changes jsonb;
  v_id text;
  k text;
begin
  if tg_op = 'INSERT' then
    v_changes := to_jsonb(new);
    v_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'key');
  elsif tg_op = 'UPDATE' then
    v_changes := '{}'::jsonb;
    for k in select jsonb_object_keys(to_jsonb(new)) loop
      if k <> 'updated_at' and (to_jsonb(new) -> k) is distinct from (to_jsonb(old) -> k) then
        v_changes := v_changes || jsonb_build_object(k, jsonb_build_object('avant', to_jsonb(old) -> k, 'apres', to_jsonb(new) -> k));
      end if;
    end loop;
    if v_changes = '{}'::jsonb then
      return new;
    end if;
    v_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'key');
  else
    v_changes := to_jsonb(old);
    v_id := coalesce(to_jsonb(old) ->> 'id', to_jsonb(old) ->> 'key');
  end if;

  insert into public.audit_logs (actor_id, actor_email, action, table_name, record_id, changes)
  values (
    auth.uid(),
    (select email from public.profiles where id = auth.uid()),
    lower(tg_op),
    tg_table_name,
    v_id,
    v_changes
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'products', 'product_variants', 'categories', 'collections', 'flavors', 'occasions',
    'gift_boxes', 'gift_box_options', 'media', 'instagram_posts', 'homepage_sections',
    'banners', 'stores', 'site_settings', 'profiles', 'quote_requests', 'contact_messages'
  ] loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_trigger()', t, t);
  end loop;
end $$;
