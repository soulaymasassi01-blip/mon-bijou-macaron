import { ProductCard } from "@/components/site/ProductCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { getPublishedProducts, getSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";

export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Nos macarons",
  description: "Les macarons Mon Bijou Macaron, à l'unité et en assortiments. Macarons en Tunisie.",
  path: "/macarons",
});

export default async function MacaronsPage() {
  const [products, settings] = await Promise.all([getPublishedProducts(), getSettings()]);
  const macarons = products.filter((p) => p.product_type === "macaron");
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Nos macarons" }]} />
      <header className="mb-14 mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-3xl">
          <p className="eyebrow">Le cœur de la maison</p>
          <h1 className="display-lg mt-4">Nos macarons</h1>
        </div>
        <Link href="/saveurs" className="btn btn-outline">Le nuancier des saveurs</Link>
      </header>
      {macarons.length ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
          {macarons.map((p) => <li key={p.id}><ProductCard product={p} showPrices={settings.ordering.show_prices} /></li>)}
        </ul>
      ) : (
        <EmptyState title="Nos macarons arrivent" text="Leur présentation est en préparation." action={{ label: "Voir les coffrets", href: "/coffrets" }} />
      )}
    </div>
  );
}
