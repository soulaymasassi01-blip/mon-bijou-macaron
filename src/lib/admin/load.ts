import "server-only";
import { notFound } from "next/navigation";
import { RESOURCES, allFields, type RelationKey, type Resource } from "@/lib/admin/resources";
import { loadRelationOptions } from "@/lib/admin/relations";
import { serverClient } from "@/lib/supabase/server";
import type { Media } from "@/lib/types";

export function getResource(key: string): Resource {
  const r = RESOURCES[key];
  if (!r) notFound();
  return r;
}

/** Version sérialisable (sans fonctions) pour les composants client. */
export function clientResource(r: Resource) {
  const { publicPath: _p, ...rest } = r;
  void _p;
  return rest;
}

export async function loadFormContext(r: Resource, record: Record<string, unknown> | null) {
  const fields = allFields(r);
  const rels = fields.filter((f) => f.relation).map((f) => f.relation as RelationKey);
  const mediaIds = record ? fields.filter((f) => f.type === "media").map((f) => record[f.name]).filter(Boolean) as string[] : [];
  const db = await serverClient();
  const [relationOptions, mediaRows] = await Promise.all([
    loadRelationOptions(rels),
    mediaIds.length ? db.from("media").select("*").in("id", mediaIds) : Promise.resolve({ data: [] as Media[] }),
  ]);
  const media = Object.fromEntries(((mediaRows.data ?? []) as Media[]).map((m) => [m.id, m]));
  return { relationOptions: relationOptions as Record<string, { value: string; label: string }[]>, media };
}
