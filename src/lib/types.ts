// Types partagés, alignés sur supabase/migrations/*.sql

export type PublishStatus = "draft" | "published" | "archived";
export type Verification = "a_valider" | "source_tierce" | "verifie" | "rejete";
export type Lifecycle = "actuel" | "saisonnier" | "ancienne_creation";
export type Availability = "disponible" | "sur_commande" | "indisponible" | "saisonnier";
export type InquiryStatus = "nouveau" | "en_cours" | "contacte" | "devis_envoye" | "traite" | "archive";
export type AppRole = "admin" | "editor";
export type RightsStatus = "autorise" | "a_verifier" | "refuse";

export interface Media {
  id: string;
  bucket: string;
  path: string;
  public_url: string | null;
  kind: "image" | "video";
  mime_type: string;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  alt_text: string;
  title: string | null;
  folder: string;
  tags: string[];
  source_type: string;
  source_url: string | null;
  credit: string | null;
  rights_status: RightsStatus;
  created_at: string;
}

export interface Category {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  cover_media_id: string | null;
  sort_order: number;
  status: PublishStatus;
  show_in_menu: boolean;
  seo_title: string | null;
  seo_description: string | null;
  cover?: Media | null;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  banner_media_id: string | null;
  is_seasonal: boolean;
  starts_at: string | null;
  ends_at: string | null;
  status: PublishStatus;
  verification: Verification;
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  banner?: Media | null;
}

export interface Occasion {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cover_media_id: string | null;
  is_active: boolean;
  sort_order: number;
  cover?: Media | null;
}

export interface Flavor {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  color_hex: string | null;
  media_id: string | null;
  is_available: boolean;
  extra_price_millimes: number | null;
  allergens_info: string | null;
  allergens_verified: boolean;
  status: PublishStatus;
  verification: Verification;
  sort_order: number;
  media?: Media | null;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  sku: string | null;
  price_millimes: number | null;
  piece_count: number | null;
  weight_grams: number | null;
  is_available: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  category_id: string | null;
  product_type: string;
  lifecycle: Lifecycle;
  availability: Availability;
  status: PublishStatus;
  verification: Verification;
  price_millimes: number | null;
  piece_count: number | null;
  weight_grams: number | null;
  format: string | null;
  colors: string[];
  is_new: boolean;
  is_featured: boolean;
  featured_order: number;
  publish_at: string | null;
  unpublish_at: string | null;
  published_at: string | null;
  source_url: string | null;
  source_published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductCard extends Product {
  category: Pick<Category, "id" | "slug" | "name" | "parent_id"> | null;
  images: { media: Media; sort_order: number; is_cover: boolean }[];
  flavors: Pick<Flavor, "id" | "slug" | "name" | "color_hex">[];
  collections: Pick<Collection, "id" | "slug" | "name">[];
  occasions: Pick<Occasion, "id" | "slug" | "name">[];
  variants: ProductVariant[];
}

export interface GiftBox {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  product_id: string | null;
  media_id: string | null;
  capacity: number;
  min_flavors: number;
  max_flavors: number | null;
  max_per_flavor: number | null;
  price_millimes: number | null;
  availability: Availability;
  allow_custom_composition: boolean;
  allow_message: boolean;
  message_max_length: number;
  status: PublishStatus;
  verification: Verification;
  sort_order: number;
  media?: Media | null;
  options?: GiftBoxOption[];
  flavor_ids?: string[];
}

export interface GiftBoxOption {
  id: string;
  gift_box_id: string;
  kind: string;
  name: string;
  price_millimes: number | null;
  is_available: boolean;
  sort_order: number;
}

export interface Store {
  id: string;
  slug: string;
  name: string;
  kind: "boutique" | "point_de_vente" | "corner";
  address_line: string | null;
  city: string | null;
  postal_code: string | null;
  phone: string | null;
  email: string | null;
  opening_hours: { days: string; hours: string }[];
  latitude: number | null;
  longitude: number | null;
  google_maps_url: string | null;
  media_id: string | null;
  status: PublishStatus;
  verification: Verification;
  sort_order: number;
  internal_notes: string | null;
  media?: Media | null;
}

export interface HomepageSection {
  id: string;
  key: string;
  label: string;
  eyebrow: string | null;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  cta_label: string | null;
  cta_href: string | null;
  cta2_label: string | null;
  cta2_href: string | null;
  media_id: string | null;
  video_media_id: string | null;
  is_visible: boolean;
  sort_order: number;
  settings: Record<string, unknown>;
  media?: Media | null;
  video?: Media | null;
}

export interface Banner {
  id: string;
  kind: string;
  message: string;
  link_label: string | null;
  link_href: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface InstagramPost {
  id: string;
  url: string;
  caption: string | null;
  posted_at: string | null;
  media_type: string;
  media_id: string | null;
  product_id: string | null;
  processing_status: "a_traiter" | "associe" | "ignore";
  show_in_gallery: boolean;
  rights_status: RightsStatus;
  sort_order: number;
  notes: string | null;
  media?: Media | null;
}

export interface Settings {
  identity: {
    brand_name: string;
    baseline: string;
    logo_media_id: string | null;
    logo_dark_media_id: string | null;
    favicon_media_id: string | null;
    logo_is_official: boolean;
  };
  contact: {
    phone: string;
    whatsapp: string;
    whatsapp_message: string;
    email: string;
    instagram_url: string;
    facebook_url: string;
    tiktok_url: string;
    address: string;
  };
  ordering: { mode: string; summary: string; delivery_info: string; pickup_info: string; show_prices: boolean };
  features: {
    box_builder: boolean;
    events: boolean;
    corporate: boolean;
    instagram_gallery: boolean;
    whatsapp_button: boolean;
    quote_upload: boolean;
    story_page: boolean;
    announcement_bar: boolean;
  };
  seo: {
    default_title: string;
    title_template: string;
    default_description: string;
    og_media_id: string | null;
    google_site_verification: string;
  };
  legal: {
    company_name: string;
    legal_form: string;
    tax_id: string;
    registry: string;
    address: string;
    publisher: string;
    email: string;
    host: string;
    data_host: string;
    published: boolean;
  };
  theme: Record<string, string | boolean>;
  story: { title: string; intro: string; body: string; media_id: string | null; published: boolean };
  locales: { default: string; enabled: string[]; available: string[] };
}
