import { StoreCard } from "@/components/site/StoreCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { getStores } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Nos boutiques",
  description: "Adresses, horaires et itinéraires des boutiques et points de vente Mon Bijou Macaron en Tunisie.",
  path: "/boutiques",
});

export default async function StoresPage() {
  const stores = await getStores();
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Nos boutiques" }]} />
      <header className="mb-14 mt-8 max-w-3xl">
        <p className="eyebrow">Venir nous voir</p>
        <h1 className="display-lg mt-4">Nos boutiques</h1>
      </header>
      {stores.length ? (
        <ul className="grid gap-16 border-t border-line pt-14 lg:grid-cols-2">
          {stores.map((s) => <li key={s.id}><StoreCard store={s} /></li>)}
        </ul>
      ) : (
        <EmptyState title="Nos adresses arrivent" text="Les informations de nos points de vente sont en cours de vérification. Contactez-nous en attendant." action={{ label: "Nous contacter", href: "/contact" }} />
      )}
    </div>
  );
}
