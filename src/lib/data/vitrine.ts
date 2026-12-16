import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { DEFAULT_VITRINE, mergeVitrine, type Vitrine } from "@/lib/vitrine";

/** Contenu public du site vitrine (site_settings, clé « vitrine »), complété par les valeurs par défaut. */
export async function getVitrine(): Promise<Vitrine> {
  const db = publicClient();
  if (!db) return DEFAULT_VITRINE;
  const { data, error } = await db.from("site_settings").select("value").eq("key", "vitrine").maybeSingle();
  if (error) console.error("[data:vitrine]", error);
  return mergeVitrine(data?.value);
}
