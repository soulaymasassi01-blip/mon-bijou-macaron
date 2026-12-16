import { notFound } from "next/navigation";
import { ServicePage } from "@/components/site/ServicePage";
import { getHomepageSections, getOccasions, getSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Cadeaux d'entreprise",
  description: "Coffrets de macarons pour vos clients, partenaires et collaborateurs. Demandez un devis à Mon Bijou Macaron.",
  path: "/cadeaux-entreprise",
});

export default async function CorporatePage() {
  const [settings, sections, occasions] = await Promise.all([getSettings(), getHomepageSections(), getOccasions()]);
  if (!settings.features.corporate) notFound();
  const section = sections.find((s) => s.key === "entreprises");
  const offers = Array.isArray(section?.settings?.offers) ? (section!.settings.offers as string[]) : [];
  return (
    <ServicePage
      crumb="Cadeaux d'entreprise"
      eyebrow="Professionnels"
      title={section?.title ?? "Cadeaux d'entreprise"}
      intro={section?.subtitle ?? "Des attentions gourmandes à l'image de votre entreprise."}
      section={section}
      offers={offers}
      occasions={occasions}
      type="entreprise"
      allowUpload={settings.features.quote_upload}
      source="/cadeaux-entreprise"
    />
  );
}
