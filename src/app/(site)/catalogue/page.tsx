import { Suspense } from "react";
import { CatalogBrowser } from "@/components/site/CatalogBrowser";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getCategories, getPublishedProducts, getSettings } from "@/lib/data/public";
import { getCategoryTree } from "@/lib/data/catalog-page";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Catalogue",
  description: "Le catalogue des créations Mon Bijou Macaron : macarons, coffrets et éditions de saison. Recherchez et filtrez par saveur, collection ou occasion.",
  path: "/catalogue",
});

export default async function CataloguePage() {
  const [products, categories, tree, settings] = await Promise.all([getPublishedProducts(), getCategories(), getCategoryTree(), getSettings()]);
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Catalogue" }]} />
      <header className="mb-12 mt-8 max-w-3xl">
        <p className="eyebrow">Toutes nos créations</p>
        <h1 className="display-lg mt-4">Le catalogue</h1>
      </header>
      <Suspense fallback={<p className="text-sm text-cocoa-soft">Chargement du catalogue…</p>}>
        <CatalogBrowser
          products={products}
          categories={categories.map((c) => ({ value: c.slug, label: c.parent_id ? `— ${c.name}` : c.name }))}
          categoryTree={tree}
          showPrices={settings.ordering.show_prices}
        />
      </Suspense>
    </div>
  );
}
