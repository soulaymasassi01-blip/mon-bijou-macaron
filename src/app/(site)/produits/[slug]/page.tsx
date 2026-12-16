import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView, relatedProducts } from "@/components/site/ProductView";
import { getGiftBoxes, getProductBySlug, getPublishedProducts, getSettings, getStores } from "@/lib/data/public";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateStaticParams() {
  const products = await getPublishedProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/produits/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Création introuvable" };
  return pageMetadata({
    title: p.seo_title || p.name,
    description: p.seo_description || p.short_description || `${p.name} — une création Mon Bijou Macaron.`,
    path: `/produits/${p.slug}`,
    image: p.images[0] ? mediaUrl(p.images[0].media) : null,
  });
}

export default async function ProductPage({ params }: PageProps<"/produits/[slug]">) {
  const { slug } = await params;
  const [product, all, boxes, settings, stores] = await Promise.all([
    getProductBySlug(slug), getPublishedProducts(), getGiftBoxes(), getSettings(), getStores(),
  ]);
  if (!product) notFound();
  return (
    <ProductView
      product={product}
      related={relatedProducts(product, all)}
      boxes={product.product_type === "macaron" ? boxes : []}
      settings={settings}
      hasStores={stores.length > 0}
    />
  );
}
