/**
 * Configuration PUBLIQUE du projet Supabase de production.
 *
 * La clé « anon » n'est pas un secret : elle est envoyée à tous les navigateurs
 * et ne donne que les droits du rôle anonyme, limités par les règles RLS.
 * Elle sert de valeur de secours quand la variable d'environnement est absente
 * ou mal copiée (caractères parasites). La clé « service role » n'est jamais
 * placée dans le code.
 */
export const PUBLIC_SUPABASE_URL = "https://xzgodkjieyaaetglpjzj.supabase.co";
export const PUBLIC_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh6Z29ka2ppZXlhYWV0Z2xwanpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MzM3NzEsImV4cCI6MjExMzAwOTc3MX0.yxbPdHIk3bHMigsz1YaC2H0jiIvxboDAWwv1H5rwEpo";
