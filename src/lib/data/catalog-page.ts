import "server-only";
import { getCategories } from "@/lib/data/public";

/** Arborescence : slug → slugs de toutes les sous-catégories (récursif). */
export async function getCategoryTree(): Promise<[string, string[]][]> {
  const cats = await getCategories();
  const byParent = new Map<string, typeof cats>();
  for (const c of cats) if (c.parent_id) byParent.set(c.parent_id, [...(byParent.get(c.parent_id) ?? []), c]);
  const descendants = (id: string): string[] =>
    (byParent.get(id) ?? []).flatMap((child) => [child.slug, ...descendants(child.id)]);
  return cats.map((c) => [c.slug, descendants(c.id)]);
}
