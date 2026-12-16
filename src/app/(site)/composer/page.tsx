import { notFound } from "next/navigation";
import { BoxBuilder } from "@/components/site/BoxBuilder";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getFlavors, getGiftBoxes, getSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Composer mon coffret",
  description: "Composez votre coffret de macarons Mon Bijou Macaron : format, saveurs et message personnalisé.",
  path: "/composer",
});

export default async function ComposerPage({ searchParams }: PageProps<"/composer">) {
  const [settings, boxes, flavors, sp] = await Promise.all([getSettings(), getGiftBoxes(), getFlavors(), searchParams]);
  const composable = boxes.filter((b) => b.allow_custom_composition && b.availability !== "indisponible" && (b.flavor_ids?.length ?? 0) > 0);
  // Prestation désactivée tant qu'elle n'est pas confirmée et configurée
  if (!settings.features.box_builder || !composable.length) notFound();
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Coffrets cadeaux", href: "/coffrets" }, { label: "Composer mon coffret" }]} />
      <header className="mb-14 mt-8 max-w-3xl">
        <p className="eyebrow">Signature</p>
        <h1 className="display-lg mt-4">Composez votre coffret</h1>
        <p className="lead mt-5">Choisissez un format, vos saveurs, ajoutez un mot : la boutique s&apos;occupe du reste.</p>
      </header>
      <BoxBuilder boxes={composable} flavors={flavors} showPrices={settings.ordering.show_prices} initialSlug={typeof sp.coffret === "string" ? sp.coffret : undefined} />
    </div>
  );
}
