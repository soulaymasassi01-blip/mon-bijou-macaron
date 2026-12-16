import "server-only";
import { serverClient } from "@/lib/supabase/server";
import type { RelationKey } from "@/lib/admin/resources";

const SOURCES: Record<RelationKey, { table: string; label: string }> = {
  categories: { table: "categories", label: "name" },
  products: { table: "products", label: "name" },
  flavors: { table: "flavors", label: "name" },
  collections: { table: "collections", label: "name" },
  occasions: { table: "occasions", label: "name" },
};

export async function loadRelationOptions(keys: RelationKey[]) {
  const db = await serverClient();
  const out: Partial<Record<RelationKey, { value: string; label: string }[]>> = {};
  await Promise.all(
    [...new Set(keys)].map(async (k) => {
      const src = SOURCES[k];
      const { data } = await db.from(src.table).select(k === "occasions" ? `id, ${src.label}` : `id, ${src.label}, status`).order(src.label).limit(2000);
      out[k] = ((data ?? []) as unknown as Record<string, string>[]).map((r) => ({
        value: r.id,
        label: `${r[src.label]}${r.status && r.status !== "published" ? ` (${r.status === "draft" ? "brouillon" : "archivé"})` : ""}`,
      }));
    }),
  );
  return out;
}
