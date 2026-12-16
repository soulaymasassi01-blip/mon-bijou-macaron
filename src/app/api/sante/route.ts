import { NextResponse } from "next/server";
import { publicClient } from "@/lib/supabase/public";
import { PUBLIC_KEY_SOURCE, SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/env";
import { cleanEnvValue, isPlausibleSecretKey } from "@/lib/env-normalize";

export const dynamic = "force-dynamic";

/**
 * État de la connexion aux données publiques, sans aucune valeur secrète :
 * indique seulement si les lectures anonymes aboutissent.
 */
export async function GET() {
  const db = publicClient();
  const key = SUPABASE_ANON_KEY;
  const keyKind = !key ? "absente" : key.startsWith("sb_publishable_") ? "publishable" : key.startsWith("sb_secret_") ? "secret (à ne pas utiliser ici)" : key.split(".").length === 3 ? "jwt" : "format inconnu";
  const out: Record<string, unknown> = {
    supabase_configure: Boolean(db),
    hote_supabase: SUPABASE_URL ? new URL(SUPABASE_URL).host : null,
    chemin_supabase: SUPABASE_URL ? new URL(SUPABASE_URL).pathname : null,
    type_cle_publique: keyKind,
    source_cle_publique: PUBLIC_KEY_SOURCE,
    cle_serveur_valide: isPlausibleSecretKey(cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)),
  };
  if (db) {
    for (const table of ["site_settings", "homepage_sections", "media"] as const) {
      const { count, error } = await db.from(table).select("*", { count: "exact", head: true });
      out[table] = error ? { erreur: error.code || error.message } : { lignes: count };
    }
  }
  return NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
}
