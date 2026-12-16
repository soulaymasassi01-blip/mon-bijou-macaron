import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = { ...pageMetadata({ title: "Mentions légales", path: "/mentions-legales" }), robots: { index: false } };

export default async function LegalPage() {
  const { legal, identity, contact } = await getSettings();
  const rows: [string, string][] = [
    ["Raison sociale", legal.company_name],
    ["Forme juridique", legal.legal_form],
    ["Matricule fiscal", legal.tax_id],
    ["Registre (RNE)", legal.registry],
    ["Siège", legal.address],
    ["Directeur de la publication", legal.publisher],
    ["Contact", legal.email || contact.email],
    ["Hébergement du site", legal.host],
    ["Hébergement des données", legal.data_host],
  ].filter(([, v]) => v) as [string, string][];
  return (
    <div className="container-page max-w-3xl py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Mentions légales" }]} />
      <h1 className="display-lg mt-8">Mentions légales</h1>
      {legal.published ? null : (
        <p className="mt-6 border-l-2 border-champagne pl-4 text-sm text-cocoa-soft">Les informations légales de l&apos;éditeur sont en cours de complétion.</p>
      )}
      <dl className="mt-10 divide-y divide-line border-y border-line">
        <div className="grid gap-1 py-4 sm:grid-cols-3"><dt className="text-cocoa-soft">Site</dt><dd className="sm:col-span-2">{identity.brand_name}</dd></div>
        {legal.published ? rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 py-4 sm:grid-cols-3"><dt className="text-cocoa-soft">{k}</dt><dd className="sm:col-span-2">{v}</dd></div>
        )) : rows.filter(([k]) => k.startsWith("Hébergement")).map(([k, v]) => (
          <div key={k} className="grid gap-1 py-4 sm:grid-cols-3"><dt className="text-cocoa-soft">{k}</dt><dd className="sm:col-span-2">{v}</dd></div>
        ))}
      </dl>
      <h2 className="mt-14 text-3xl">Propriété intellectuelle</h2>
      <p className="mt-4 text-cocoa-soft">Les textes, photographies, logos et éléments graphiques de ce site sont la propriété de {identity.brand_name} ou de leurs auteurs respectifs. Toute reproduction sans autorisation est interdite.</p>
    </div>
  );
}
