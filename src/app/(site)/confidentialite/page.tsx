import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({ title: "Politique de confidentialité", path: "/confidentialite" });

export default async function PrivacyPage() {
  const { identity, legal, contact } = await getSettings();
  const email = legal.email || contact.email;
  return (
    <div className="container-page max-w-3xl py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Politique de confidentialité" }]} />
      <h1 className="display-lg mt-8">Politique de confidentialité</h1>
      <div className="mt-10 space-y-8 text-cocoa-soft [&_h2]:mb-3 [&_h2]:text-3xl [&_h2]:text-cocoa">
        <section>
          <h2>Données collectées</h2>
          <p>Lorsque vous utilisez nos formulaires (contact, demande de devis, composition de coffret), nous collectons les informations que vous saisissez : nom, téléphone, e-mail, détails de votre demande et, le cas échéant, l&apos;image d&apos;inspiration jointe.</p>
        </section>
        <section>
          <h2>Finalité</h2>
          <p>Ces données servent uniquement à traiter votre demande et à vous recontacter. Elles ne sont ni vendues ni cédées. Aucun cookie publicitaire ni outil de suivi tiers n&apos;est utilisé par ce site.</p>
        </section>
        <section>
          <h2>Sécurité et anti-spam</h2>
          <p>Pour limiter les abus, une empreinte non réversible de votre adresse IP est calculée ; l&apos;adresse elle-même n&apos;est pas conservée. Les données sont stockées chez notre hébergeur ({legal.data_host}) avec un accès restreint à l&apos;équipe de {identity.brand_name}.</p>
        </section>
        <section>
          <h2>Durée de conservation</h2>
          <p>Les demandes sont conservées le temps nécessaire à leur traitement et à la relation commerciale, puis archivées ou supprimées.</p>
        </section>
        <section>
          <h2>Vos droits</h2>
          <p>Conformément à la loi organique tunisienne n° 2004-63 relative à la protection des données à caractère personnel, vous pouvez demander l&apos;accès, la rectification ou la suppression de vos données{email ? <> en écrivant à <a className="underline" href={`mailto:${email}`}>{email}</a></> : " via notre formulaire de contact"}.</p>
        </section>
      </div>
    </div>
  );
}
