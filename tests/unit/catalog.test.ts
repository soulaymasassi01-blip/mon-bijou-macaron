import { describe, expect, it } from "vitest";
import { filterProducts, normalizeText, piecesBucket, searchProducts } from "@/lib/catalog";
import type { ProductCard } from "@/lib/types";

const base = {
  short_description: null, description: null, format: null, images: [], collections: [], occasions: [], is_new: false,
  is_featured: false, featured_order: 0, published_at: null, weight_grams: null, availability: "disponible",
} as unknown as ProductCard;
const mk = (o: Partial<ProductCard>) => ({ ...base, ...o }) as ProductCard;

const products = [
  mk({ slug: "a", name: "Coffret pistache", price_millimes: 43000, piece_count: 9, flavors: [{ id: "1", slug: "pistache", name: "Pistache", color_hex: null }], category: { id: "c", slug: "coffrets", name: "Coffrets", parent_id: null } }),
  mk({ slug: "b", name: "Macaron framboise", price_millimes: null, piece_count: 1, flavors: [{ id: "2", slug: "framboise", name: "Framboise", color_hex: null }], category: { id: "m", slug: "macarons", name: "Macarons", parent_id: null }, is_featured: true }),
  mk({ slug: "c", name: "Écrin crème brûlée", price_millimes: 18000, piece_count: 30, flavors: [], category: { id: "k", slug: "coffrets-enfants", name: "Box enfants", parent_id: "c" }, is_new: true }),
];

describe("catalogue", () => {
  it("recherche insensible aux accents et à la casse", () => {
    expect(normalizeText("Écrin Crème")).toBe("ecrin creme");
    expect(searchProducts(products, "creme ecrin").map((p) => p.slug)).toEqual(["c"]);
    expect(searchProducts(products, "PISTACHE").map((p) => p.slug)).toEqual(["a"]);
  });
  it("filtre par catégorie avec sous-catégories", () => {
    const tree = new Map([["coffrets", ["coffrets-enfants"]]]);
    expect(filterProducts(products, { categorie: "coffrets" }, tree).map((p) => p.slug).sort()).toEqual(["a", "c"]);
  });
  it("filtre saveur, pièces et prix (les produits sans prix sont exclus d'un filtre prix)", () => {
    expect(filterProducts(products, { saveur: "framboise" }).map((p) => p.slug)).toEqual(["b"]);
    expect(filterProducts(products, { pieces: "25+" }).map((p) => p.slug)).toEqual(["c"]);
    expect(filterProducts(products, { prixMax: 20000 }).map((p) => p.slug)).toEqual(["c"]);
  });
  it("tris", () => {
    expect(filterProducts(products, { tri: "prix-asc" }).map((p) => p.slug)).toEqual(["c", "a", "b"]);
    expect(filterProducts(products, { tri: "prix-desc" }).map((p) => p.slug)).toEqual(["a", "c", "b"]);
    expect(filterProducts(products, { tri: "selection" })[0].slug).toBe("b");
    expect(filterProducts(products, { tri: "nouveautes" })[0].slug).toBe("c");
  });
  it("tranches de pièces", () => {
    expect([1, 6, 7, 12, 13, 24, 25, null].map((n) => piecesBucket(n))).toEqual(["1-6", "1-6", "7-12", "7-12", "13-24", "13-24", "25+", null]);
  });
});
