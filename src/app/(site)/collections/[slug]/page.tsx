import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/site/ProductCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { MediaImage } from "@/components/ui/MediaImage";
import { getCollections, getPublishedProducts, getSettings } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

async function find(slug: string) {
  return (await getCollections()).find((c) => c.slug === slug) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const c = await find((await params).slug);
  if (!c) return { title: "Collection introuvable" };
  return pageMetadata({ title: c.seo_title || c.name, description: c.seo_description || c.description, path: `/collections/${c.slug}`, image: mediaUrl(c.banner) });
}

export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const [collection, products, settings] = await Promise.all([find(slug), getPublishedProducts(), getSettings()]);
  if (!collection) notFound();
  const items = products.filter((p) => p.collections.some((c) => c.id === collection.id));
  return (
    <>
      <section className={collection.banner ? "relative min-h-[60svh] bg-cocoa text-ivory" : ""}>
        {collection.banner ? <div className="absolute inset-0"><MediaImage media={collection.banner} sizes="100vw" priority className="opacity-80" /></div> : null}
        <div className={`container-page relative py-10 md:py-14 ${collection.banner ? "flex min-h-[60svh] flex-col justify-between [&_nav]:text-ivory/80" : ""}`}>
          <Breadcrumbs items={[{ label: "Collections", href: "/collections" }, { label: collection.name }]} />
          <div className="mt-10 max-w-3xl">
            <p className={`eyebrow ${collection.banner ? "!text-champagne" : ""}`}>
              {collection.is_seasonal ? "Collection saisonnière" : "Collection"}
              {collection.ends_at ? ` · jusqu'au ${formatDate(collection.ends_at)}` : ""}
            </p>
            <h1 className="display-xl mt-4">{collection.name}</h1>
            {collection.description ? <p className="mt-6 max-w-xl text-lg opacity-85">{collection.description}</p> : null}
          </div>
        </div>
      </section>
      <section className="container-page py-16">
        {items.length ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
            {items.map((p) => <li key={p.id}><ProductCard product={p} showPrices={settings.ordering.show_prices} /></li>)}
          </ul>
        ) : (
          <EmptyState title="Créations à venir" text="Les créations de cette collection seront bientôt présentées." />
        )}
      </section>
    </>
  );
}
