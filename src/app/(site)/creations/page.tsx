import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import { getCategories, getPublishedProducts } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Nos créations",
  description: "Toutes les familles de créations Mon Bijou Macaron : macarons, coffrets et éditions de saison.",
  path: "/creations",
});

const TINTS = ["#E9C4C4", "#B9C7A1", "#C9A86A", "#D9B8A6"];

export default async function CreationsPage() {
  const [categories, products] = await Promise.all([getCategories(), getPublishedProducts()]);
  const roots = categories.filter((c) => !c.parent_id);
  const count = (id: string) => {
    const ids = new Set([id, ...categories.filter((c) => c.parent_id === id).map((c) => c.id)]);
    return products.filter((p) => p.category && ids.has(p.category.id)).length;
  };
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Nos créations" }]} />
      <header className="mb-14 mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-3xl">
          <p className="eyebrow">La maison</p>
          <h1 className="display-lg mt-4">Nos créations</h1>
        </div>
        <Link href="/catalogue" className="btn btn-outline">Tout le catalogue</Link>
      </header>
      {roots.length ? (
        <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {roots.map((c, i) => {
            const subs = categories.filter((s) => s.parent_id === c.id);
            return (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
                    {c.cover ? <MediaImage media={c.cover} sizes="(min-width: 1024px) 33vw, 50vw" className="transition-transform duration-[1.4s] group-hover:scale-[1.04]" /> : <div className="flex size-full items-center justify-center" style={{ background: `color-mix(in srgb, ${TINTS[i % 4]} 28%, #FFFDF9)` }}><MacaronArt shell={TINTS[i % 4]} className="w-1/2" /></div>}
                  </div>
                  <h2 className="mt-5 text-[2.2rem]">{c.name}</h2>
                  <p className="text-sm text-cocoa-soft">{count(c.id)} création{count(c.id) > 1 ? "s" : ""}</p>
                </Link>
                {subs.length ? (
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {subs.map((s) => <li key={s.id}><Link href={`/categories/${s.slug}`} className="link-underline">{s.name}</Link></li>)}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="Nos créations arrivent" text="La présentation de nos familles de créations est en préparation." action={{ label: "Nous contacter", href: "/contact" }} />
      )}
    </div>
  );
}
