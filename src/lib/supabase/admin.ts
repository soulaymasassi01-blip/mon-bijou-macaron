import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/env";
import { cleanEnvValue } from "@/lib/env-normalize";

/**
 * Client « service role » — contourne RLS. À n'utiliser que côté serveur, pour
 * des opérations précises et après vérification des droits (invitations, dépôt
 * sécurisé des pièces jointes de devis). Retourne null si la clé est absente.
 */
export function adminClient() {
  const key = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
