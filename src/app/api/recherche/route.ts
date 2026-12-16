import { NextResponse } from "next/server";
import { getPublishedProducts } from "@/lib/data/public";
import { searchProducts } from "@/lib/catalog";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  if (q.trim().length < 2) return NextResponse.json({ results: [] });
  const products = await getPublishedProducts();
  const results = searchProducts(products, q)
    .slice(0, 6)
    .map((p) => ({ slug: p.slug, name: p.name, category: p.category?.name ?? null }));
  return NextResponse.json({ results }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
