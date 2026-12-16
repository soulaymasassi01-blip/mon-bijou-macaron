import { cleanEnvValue, isPlausiblePublicKey, normalizeEnvUrl } from "./env-normalize";
import { PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_URL } from "./public-config";

// Adresse publique du site : NEXT_PUBLIC_SITE_URL si elle est définie, sinon
// l'adresse de production que Vercel fournit automatiquement à chaque build.
export const SITE_URL =
  normalizeEnvUrl(process.env.NEXT_PUBLIC_SITE_URL) ||
  normalizeEnvUrl(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL) ||
  normalizeEnvUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  "http://localhost:3000";
const envSupabaseUrl = normalizeEnvUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const envAnonKey = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
// Une clé publique mal copiée ne doit pas couper le site : on reprend alors la
// configuration publique du projet de production, si l'adresse est la sienne
// (ou absente). Une autre adresse (environnement de test) n'est jamais mêlée.
const useBuiltIn = !isPlausiblePublicKey(envAnonKey) && (!envSupabaseUrl || envSupabaseUrl === PUBLIC_SUPABASE_URL);
export const SUPABASE_URL = useBuiltIn ? PUBLIC_SUPABASE_URL : envSupabaseUrl;
export const SUPABASE_ANON_KEY = useBuiltIn ? PUBLIC_SUPABASE_ANON_KEY : envAnonKey;
export const PUBLIC_KEY_SOURCE: "environnement" | "configuration publique" = useBuiltIn ? "configuration publique" : "environnement";
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
