import { notFound } from "next/navigation";
import { ServicePage } from "@/components/site/ServicePage";
import { getHomepageSections, getOccasions, getSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Événements et personnalisation",
  description: "Mariages, fiançailles, anniversaires : Mon Bijou Macaron accompagne vos événements. Demandez un devis personnalisé.",
  path: "/evenements",
});

export default async function EventsPage({ searchParams }: PageProps<"/evenements">) {
  const [settings, sections, occasions, sp] = await Promise.all([getSettings(), getHomepageSections(), getOccasions(), searchParams]);
  // Prestation à confirmer par les propriétaires : page désactivée par défaut
  if (!settings.features.events) notFound();
  const section = sections.find((s) => s.key === "evenements");
  const offers = Array.isArray(section?.settings?.offers) ? (section!.settings.offers as string[]) : [];
  return (
    <ServicePage
      crumb="Événements"
      eyebrow={section?.eyebrow ?? "Sur mesure"}
      title={section?.title ?? "Vos événements"}
      intro={section?.subtitle ?? "Des créations pensées pour vos plus beaux moments."}
      section={section}
      offers={offers}
      occasions={occasions.filter((o) => o.slug !== "cadeaux-professionnels")}
      type="evenement"
      productSlug={typeof sp.produit === "string" ? sp.produit : undefined}
      allowUpload={settings.features.quote_upload}
      source="/evenements"
    />
  );
}
