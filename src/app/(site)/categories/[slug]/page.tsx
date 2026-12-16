import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/site/CatalogBrowser";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getCategories, getPublishedProducts, getSettings } from "@/lib/data/public";
import { getCategoryTree } from "@/lib/data/catalog-page";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCategories()).find((x) => x.slug === slug);
  if (!c) return { title: "Catégorie introuvable" };
  return pageMetadata({ title: c.seo_title || c.name, description: c.seo_description || c.description, path: `/categories/${c.slug}`, image: mediaUrl(c.cover) });
}

export default async function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  const { slug } = await params;
  const [categories, products, tree, settings] = await Promise.all([getCategories(), getPublishedProducts(), getCategoryTree(), getSettings()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const parent = category.parent_id ? categories.find((c) => c.id === category.parent_id) : null;
  const subs = categories.filter((c) => c.parent_id === category.id);
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Nos créations", href: "/creations" }, ...(parent ? [{ label: parent.name, href: `/categories/${parent.slug}` }] : []), { label: category.name }]} />
      <header className="mb-12 mt-8 max-w-3xl">
        <p className="eyebrow">{parent ? parent.name : "Nos créations"}</p>
        <h1 className="display-lg mt-4">{category.name}</h1>
        {category.description ? <p className="lead mt-5">{category.description}</p> : null}
        {subs.length ? (
          <ul className="mt-8 flex flex-wrap gap-2">
            {subs.map((s) => <li key={s.id}><Link href={`/categories/${s.slug}`} className="inline-block border border-line bg-ivory px-4 py-2 text-sm hover:border-cocoa">{s.name}</Link></li>)}
          </ul>
        ) : null}
      </header>
      <Suspense fallback={null}>
        <CatalogBrowser products={products} categories={[]} categoryTree={tree} showPrices={settings.ordering.show_prices} lockedCategory={category.slug} />
      </Suspense>
    </div>
  );
}
