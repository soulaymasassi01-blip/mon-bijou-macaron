import type { MetadataRoute } from "next";
import { getCategories, getCollections, getFlavors, getGiftBoxes, getPublishedProducts, getSettings, getStores } from "@/lib/data/public";
import { SITE_URL } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [s, products, categories, collections, flavors, boxes, stores] = await Promise.all([
    getSettings(), getPublishedProducts(), getCategories(), getCollections(), getFlavors(), getGiftBoxes(), getStores(),
  ]);
  const page = (path: string, priority = 0.6, lastModified?: string | null): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    priority,
    ...(lastModified ? { lastModified } : {}),
  });
  const pages = [
    page("/", 1),
    page("/catalogue", 0.9),
    page("/creations", 0.8),
    page("/coffrets", 0.8),
    page("/contact", 0.6),
    page("/mentions-legales", 0.1),
    page("/confidentialite", 0.1),
  ];
  if (products.some((p) => p.product_type === "macaron")) pages.push(page("/macarons", 0.8));
  if (flavors.length) pages.push(page("/saveurs", 0.7));
  if (collections.length) pages.push(page("/collections", 0.7));
  if (stores.length) pages.push(page("/boutiques", 0.8));
  if (s.features.events) pages.push(page("/evenements", 0.7));
  if (s.features.corporate) pages.push(page("/cadeaux-entreprise", 0.7));
  if (s.features.box_builder && boxes.some((b) => b.allow_custom_composition)) pages.push(page("/composer", 0.6));
  if (s.features.story_page && s.story.published) pages.push(page("/notre-histoire", 0.5));
  return [
    ...pages,
    ...categories.map((c) => page(`/categories/${c.slug}`, 0.7)),
    ...collections.map((c) => page(`/collections/${c.slug}`, 0.6)),
    ...products.map((p) => page(`/produits/${p.slug}`, 0.7, p.updated_at)),
  ];
}
