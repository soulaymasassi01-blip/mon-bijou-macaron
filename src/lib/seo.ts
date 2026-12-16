import type { Metadata } from "next";
import { SITE_URL } from "@/lib/env";
import { mediaUrl } from "@/lib/media";
import type { ProductCard, Settings, Store } from "@/lib/types";

export function pageMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
}): Metadata {
  return {
    title,
    description: description ?? undefined,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      title,
      description: description ?? undefined,
      url: `${SITE_URL}${path}`,
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description: description ?? undefined },
  };
}

export function localBusinessJsonLd(settings: Settings, stores: Store[], logoUrl: string | null) {
  const sameAs = [settings.contact.instagram_url, settings.contact.facebook_url, settings.contact.tiktok_url].filter(Boolean);
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organisation`,
    name: settings.identity.brand_name,
    url: SITE_URL,
    ...(logoUrl ? { logo: logoUrl } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
  // Les fiches LocalBusiness ne sont générées que pour les boutiques publiées (donc vérifiées).
  const shops = stores.map((s) => ({
    "@context": "https://schema.org",
    "@type": ["Bakery", "LocalBusiness"],
    "@id": `${SITE_URL}/boutiques#${s.slug}`,
    name: `${settings.identity.brand_name} — ${s.name}`,
    parentOrganization: { "@id": `${SITE_URL}/#organisation` },
    url: `${SITE_URL}/boutiques`,
    ...(s.phone ? { telephone: s.phone } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: s.address_line ?? undefined,
      addressLocality: s.city ?? undefined,
      postalCode: s.postal_code ?? undefined,
      addressCountry: "TN",
    },
    ...(s.latitude && s.longitude ? { geo: { "@type": "GeoCoordinates", latitude: s.latitude, longitude: s.longitude } } : {}),
    ...(s.media ? { image: mediaUrl(s.media) } : {}),
  }));
  return [org, ...shops];
}

export function productJsonLd(p: ProductCard, brand: string) {
  const images = p.images.map((i) => mediaUrl(i.media)).filter(Boolean);
  const availability =
    p.availability === "indisponible" ? "https://schema.org/OutOfStock"
    : p.availability === "sur_commande" ? "https://schema.org/PreOrder"
    : "https://schema.org/InStock";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.short_description || p.description || undefined,
    image: images.length ? images : undefined,
    url: `${SITE_URL}/produits/${p.slug}`,
    brand: { "@type": "Brand", name: brand },
    category: p.category?.name,
    // Une offre n'est déclarée que si un prix vérifié est publié. Aucun avis n'est généré.
    ...(p.price_millimes !== null
      ? {
          offers: {
            "@type": "Offer",
            price: (p.price_millimes / 1000).toFixed(3),
            priceCurrency: "TND",
            availability,
            url: `${SITE_URL}/produits/${p.slug}`,
          },
        }
      : {}),
  };
}
