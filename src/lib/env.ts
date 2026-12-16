import { cleanEnvValue, normalizeEnvUrl } from "./env-normalize";

// Adresse publique du site : NEXT_PUBLIC_SITE_URL si elle est définie, sinon
// l'adresse de production que Vercel fournit automatiquement à chaque build.
export const SITE_URL =
  normalizeEnvUrl(process.env.NEXT_PUBLIC_SITE_URL) ||
  normalizeEnvUrl(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL) ||
  normalizeEnvUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  "http://localhost:3000";
export const SUPABASE_URL = normalizeEnvUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
