import "server-only";
import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import { DEFAULT_SETTINGS, mergeSettings } from "@/lib/settings";
import type {
  Banner, Category, Collection, Flavor, GiftBox, HomepageSection, InstagramPost, Media, Occasion,
  ProductCard, Settings, Store,
} from "@/lib/types";

/*
 * Lectures publiques. Toutes passent par la clé anonyme : la base (RLS) ne
 * renvoie que les contenus publiés, vérifiés et dans leur fenêtre de diffusion.
 */

export const PRODUCT_SELECT = `*,
  category:categories(id,slug,name,parent_id),
  images:product_images(sort_order,is_cover,media:media(*)),
  flavors:product_flavors(flavor:flavors(id,slug,name,color_hex)),
  collections:product_collections(collection:collections(id,slug,name)),
  occasions:product_occasions(occasion:occasions(id,slug,name)),
  variants:product_variants(*)`;

export type RawProduct = Omit<ProductCard, "images" | "flavors" | "collections" | "occasions"> & {
  images: { sort_order: number; is_cover: boolean; media: Media | null }[] | null;
  flavors: { flavor: ProductCard["flavors"][number] | null }[] | null;
  collections: { collection: ProductCard["collections"][number] | null }[] | null;
  occasions: { occasion: ProductCard["occasions"][number] | null }[] | null;
};

export function normalizeProduct(p: RawProduct): ProductCard {
  const images = (p.images ?? [])
    .filter((i): i is { sort_order: number; is_cover: boolean; media: Media } => Boolean(i.media))
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order);
  return {
    ...p,
    images,
    flavors: (p.flavors ?? []).map((f) => f.flavor).filter((f): f is NonNullable<typeof f> => Boolean(f)),
    collections: (p.collections ?? []).map((c) => c.collection).filter((c): c is NonNullable<typeof c> => Boolean(c)),
    occasions: (p.occasions ?? []).map((o) => o.occasion).filter((o): o is NonNullable<typeof o> => Boolean(o)),
    variants: [...(p.variants ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  };
}

function logError(scope: string, error: unknown) {
  if (error) console.error(`[data:${scope}]`, error);
}

export const getSettings = cache(async (): Promise<Settings> => {
  const db = publicClient();
  if (!db) return DEFAULT_SETTINGS;
  const { data, error } = await db.from("site_settings").select("key,value");
  logError("settings", error);
  return mergeSettings(data ?? []);
});

export const getMediaById = cache(async (id: string | null | undefined): Promise<Media | null> => {
  if (!id) return null;
  const db = publicClient();
  if (!db) return null;
  const { data } = await db.from("media").select("*").eq("id", id).maybeSingle();
  return (data as Media) ?? null;
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("categories")
    .select("*, cover:media(*)")
    .order("sort_order")
    .order("name");
  logError("categories", error);
  return (data as Category[]) ?? [];
});

export const getPublishedProducts = cache(async (): Promise<ProductCard[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("products")
    .select(PRODUCT_SELECT)
    .order("featured_order")
    .order("published_at", { ascending: false })
    .limit(1000);
  logError("products", error);
  return ((data as RawProduct[]) ?? []).map(normalizeProduct);
});

export const getProductBySlug = cache(async (slug: string): Promise<ProductCard | null> => {
  const db = publicClient();
  if (!db) return null;
  const { data, error } = await db.from("products").select(PRODUCT_SELECT).eq("slug", slug).maybeSingle();
  logError("product", error);
  return data ? normalizeProduct(data as RawProduct) : null;
});

export const getFlavors = cache(async (): Promise<Flavor[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db.from("flavors").select("*, media:media(*)").order("sort_order").order("name");
  logError("flavors", error);
  return (data as Flavor[]) ?? [];
});

export const getFlavorBySlug = cache(async (slug: string): Promise<Flavor | null> => {
  const db = publicClient();
  if (!db) return null;
  const { data } = await db.from("flavors").select("*, media:media(*)").eq("slug", slug).maybeSingle();
  return (data as Flavor) ?? null;
});

export const getCollections = cache(async (): Promise<Collection[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db.from("collections").select("*, banner:media(*)").order("sort_order");
  logError("collections", error);
  return (data as Collection[]) ?? [];
});

export const getOccasions = cache(async (): Promise<Occasion[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db.from("occasions").select("*, cover:media(*)").order("sort_order");
  logError("occasions", error);
  return (data as Occasion[]) ?? [];
});

export const getGiftBoxes = cache(async (): Promise<GiftBox[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("gift_boxes")
    .select("*, media:media(*), options:gift_box_options(*), flavors:gift_box_flavors(flavor_id)")
    .order("sort_order");
  logError("gift_boxes", error);
  return ((data as (GiftBox & { flavors: { flavor_id: string }[] })[]) ?? []).map((b) => ({
    ...b,
    options: (b.options ?? []).filter((o) => o.is_available).sort((a, c) => a.sort_order - c.sort_order),
    flavor_ids: (b.flavors ?? []).map((f) => f.flavor_id),
  }));
});

export const getStores = cache(async (): Promise<Store[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db.from("stores").select("*, media:media(*)").order("sort_order");
  logError("stores", error);
  return (data as Store[]) ?? [];
});

export const getHomepageSections = cache(async (): Promise<HomepageSection[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("homepage_sections")
    .select("*, media:media!homepage_sections_media_id_fkey(*), video:media!homepage_sections_video_media_id_fkey(*)")
    .order("sort_order");
  logError("homepage", error);
  return (data as HomepageSection[]) ?? [];
});

export const getActiveBanners = cache(async (): Promise<Banner[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db.from("banners").select("*").order("sort_order");
  logError("banners", error);
  return (data as Banner[]) ?? [];
});

export const getInstagramGallery = cache(async (limit = 12): Promise<InstagramPost[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("instagram_posts")
    .select("*, media:media(*)")
    .order("sort_order")
    .order("posted_at", { ascending: false })
    .limit(limit);
  logError("instagram", error);
  return ((data as InstagramPost[]) ?? []).filter((p) => p.media);
});
