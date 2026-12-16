import type { ProductCard } from "@/lib/types";

export function normalizeText(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function productHaystack(p: ProductCard) {
  return normalizeText(
    [p.name, p.short_description, p.description, p.format, p.category?.name, ...p.flavors.map((f) => f.name), ...p.collections.map((c) => c.name), ...p.occasions.map((o) => o.name)]
      .filter(Boolean)
      .join(" "),
  );
}

export function searchProducts(products: ProductCard[], query: string) {
  const terms = normalizeText(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return products;
  return products.filter((p) => {
    const h = productHaystack(p);
    return terms.every((t) => h.includes(t));
  });
}

export type CatalogFilters = {
  q?: string;
  categorie?: string;
  saveur?: string;
  collection?: string;
  occasion?: string;
  pieces?: string;
  prixMin?: number | null;
  prixMax?: number | null;
  tri?: "nouveautes" | "prix-asc" | "prix-desc" | "alpha" | "selection";
};

export function piecesBucket(n: number | null) {
  if (!n) return null;
  if (n <= 6) return "1-6";
  if (n <= 12) return "7-12";
  if (n <= 24) return "13-24";
  return "25+";
}

export function filterProducts(products: ProductCard[], f: CatalogFilters, categoryTree: Map<string, string[]> = new Map()) {
  let list = f.q ? searchProducts(products, f.q) : products;
  if (f.categorie) {
    const allowed = new Set([f.categorie, ...(categoryTree.get(f.categorie) ?? [])]);
    list = list.filter((p) => p.category && allowed.has(p.category.slug));
  }
  if (f.saveur) list = list.filter((p) => p.flavors.some((x) => x.slug === f.saveur));
  if (f.collection) list = list.filter((p) => p.collections.some((x) => x.slug === f.collection));
  if (f.occasion) list = list.filter((p) => p.occasions.some((x) => x.slug === f.occasion));
  if (f.pieces) list = list.filter((p) => piecesBucket(p.piece_count) === f.pieces);
  if (f.prixMin != null) list = list.filter((p) => p.price_millimes != null && p.price_millimes >= f.prixMin!);
  if (f.prixMax != null) list = list.filter((p) => p.price_millimes != null && p.price_millimes <= f.prixMax!);
  const sorted = [...list];
  switch (f.tri) {
    case "prix-asc":
      sorted.sort((a, b) => (a.price_millimes ?? Infinity) - (b.price_millimes ?? Infinity));
      break;
    case "prix-desc":
      sorted.sort((a, b) => (b.price_millimes ?? -Infinity) - (a.price_millimes ?? -Infinity));
      break;
    case "alpha":
      sorted.sort((a, b) => a.name.localeCompare(b.name, "fr"));
      break;
    case "nouveautes":
      sorted.sort((a, b) => Number(b.is_new) - Number(a.is_new) || (b.published_at ?? "").localeCompare(a.published_at ?? ""));
      break;
    default:
      sorted.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.featured_order - b.featured_order);
  }
  return sorted;
}
