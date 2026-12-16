import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { toCsv } from "@/lib/csv";
import { PRODUCT_COLUMNS } from "@/lib/admin/import";

const ENTITIES: Record<string, { table: string; select: string }> = {
  produits: { table: "products", select: "*, category:categories(slug)" },
  categories: { table: "categories", select: "*, parent:parent_id(slug)" },
  collections: { table: "collections", select: "*" },
  saveurs: { table: "flavors", select: "*" },
  coffrets: { table: "gift_boxes", select: "*, product:products(slug)" },
  boutiques: { table: "stores", select: "*" },
  occasions: { table: "occasions", select: "*" },
};
const HIDDEN = new Set(["id", "translations", "created_by", "updated_by", "parent_id", "product_id", "category_id"]);

export async function GET(req: NextRequest) {
  const profile = await getCurrentProfile();
  if (!profile?.is_active) return new NextResponse("Accès refusé", { status: 401 });
  const entity = req.nextUrl.searchParams.get("entite") ?? "produits";
  const format = req.nextUrl.searchParams.get("format") === "json" ? "json" : "csv";
  const def = ENTITIES[entity];
  if (!def) return new NextResponse("Entité inconnue", { status: 400 });
  const db = await serverClient();
  const { data, error } = await db.from(def.table).select(def.select).order("created_at", { ascending: true }).limit(10000);
  if (error) return new NextResponse(error.message, { status: 500 });
  let rows = (data ?? []) as unknown as Record<string, unknown>[];
  let columns: string[];
  if (entity === "produits") {
    rows = rows.map((r) => ({
      ...r,
      category_slug: (r.category as { slug?: string } | null)?.slug ?? "",
      price_dt: typeof r.price_millimes === "number" ? (r.price_millimes / 1000).toFixed(3).replace(".", ",") : "",
    }));
    columns = [...PRODUCT_COLUMNS];
  } else {
    rows = rows.map(({ parent, product, ...r }) => ({
      ...r,
      ...(parent !== undefined ? { parent_slug: (parent as { slug: string } | null)?.slug ?? "" } : {}),
      ...(product !== undefined ? { product_slug: (product as { slug: string } | null)?.slug ?? "" } : {}),
    }));
    columns = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((c) => !HIDDEN.has(c));
  }
  const date = new Date().toISOString().slice(0, 10);
  const name = `mon-bijou-macaron-${entity}-${date}.${format}`;
  const body = format === "json"
    ? JSON.stringify(rows.map((r) => Object.fromEntries(columns.map((c) => [c, r[c] ?? null]))), null, 2)
    : "﻿" + toCsv(columns, rows);
  return new NextResponse(body, {
    headers: {
      "Content-Type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
