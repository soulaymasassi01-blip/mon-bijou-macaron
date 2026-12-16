import type { NextConfig } from "next";
import { cleanEnvValue, normalizeEnvUrl } from "./src/lib/env-normalize";

// Une adresse mal saisie (sans https://, avec espaces ou guillemets) est corrigée ;
// une valeur inutilisable ne fait plus échouer le build : elle est signalée.
const rawSupabaseUrl = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
const normalizedSupabaseUrl = normalizeEnvUrl(rawSupabaseUrl);
if (rawSupabaseUrl && !normalizedSupabaseUrl) {
  console.warn("[config] NEXT_PUBLIC_SUPABASE_URL n'est pas une adresse valide (attendu : https://<ref>.supabase.co).");
}
const supabaseUrl = normalizedSupabaseUrl ? new URL(normalizedSupabaseUrl) : null;
const supabaseHost = supabaseUrl?.hostname ?? "localhost";
// Pile de test locale uniquement (http://localhost) — jamais en production
const isLocalSupabase = supabaseUrl?.protocol === "http:" && ["localhost", "127.0.0.1"].includes(supabaseHost);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: isLocalSupabase ? "http" : "https",
        hostname: supabaseHost,
        ...(isLocalSupabase && supabaseUrl?.port ? { port: supabaseUrl.port } : {}),
        pathname: "/storage/v1/object/public/**",
      },
    ],
    ...(isLocalSupabase ? { dangerouslyAllowLocalIP: true } : {}),
  },
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
  // Le site public est la page de la maquette fournie par la propriétaire, produite
  // par /vitrine à partir du contenu modifiable dans l'admin (Site vitrine).
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/vitrine" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    const old = [
      "/boutiques", "/cadeaux-entreprise", "/catalogue", "/categories/:path*", "/coffrets", "/collections/:path*",
      "/composer", "/contact", "/creations", "/evenements", "/macarons", "/notre-histoire", "/produits/:path*",
      "/saveurs/:path*", "/saveurs", "/collections", "/mentions-legales", "/confidentialite", "/maquette.html", "/vitrine",
    ];
    return old.map((source) => ({ source, destination: "/", permanent: false }));
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
