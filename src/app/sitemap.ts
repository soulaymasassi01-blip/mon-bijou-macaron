import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

/**
 * Le site public est la page unique de la maquette (public/maquette.html) :
 * les anciennes pages du catalogue redirigent vers l'accueil.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, priority: 1 }];
}
