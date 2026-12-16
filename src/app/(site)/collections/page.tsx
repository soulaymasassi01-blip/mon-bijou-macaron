import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import { getCollections } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Nos collections",
  description: "Collections saisonnières et éditions limitées Mon Bijou Macaron.",
  path: "/collections",
});

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Collections" }]} />
      <header className="mb-14 mt-8 max-w-3xl">
        <p className="eyebrow">Éditions limitées</p>
        <h1 className="display-lg mt-4">Nos collections</h1>
      </header>
      {collections.length ? (
        <ul className="grid gap-12 md:grid-cols-2">
          {collections.map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.slug}`} className="group block">
                <div className="relative aspect-[16/11] overflow-hidden bg-ivory">
                  {c.banner ? <MediaImage media={c.banner} sizes="(min-width: 768px) 50vw, 100vw" className="transition-transform duration-[1.4s] group-hover:scale-[1.03]" /> : <div className="flex size-full items-center justify-center bg-powder/25"><MacaronArt className="w-1/3" /></div>}
                </div>
                {c.ends_at ? <p className="eyebrow mt-5">Jusqu&apos;au {formatDate(c.ends_at)}</p> : null}
                <h2 className="mt-2 text-[2.2rem]">{c.name}</h2>
                {c.description ? <p className="mt-2 text-cocoa-soft">{c.description}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Aucune collection en cours" text="Revenez bientôt pour découvrir nos prochaines éditions." action={{ label: "Voir le catalogue", href: "/catalogue" }} />
      )}
    </div>
  );
}
