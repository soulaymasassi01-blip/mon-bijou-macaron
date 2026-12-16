import { cleanEnvValue, normalizeEnvUrl } from "./env-normalize";

export const SITE_URL = normalizeEnvUrl(process.env.NEXT_PUBLIC_SITE_URL) || "http://localhost:3000";
export const SUPABASE_URL = normalizeEnvUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
