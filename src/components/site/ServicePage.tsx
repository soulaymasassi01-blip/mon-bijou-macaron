import { QuoteForm } from "@/components/site/forms/QuoteForm";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import type { HomepageSection, Occasion } from "@/lib/types";

/** Gabarit des pages de prestations (événements, entreprises). */
export function ServicePage({
  crumb,
  eyebrow,
  title,
  intro,
  section,
  offers,
  occasions,
  type,
  productSlug,
  allowUpload,
  source,
}: {
  crumb: string;
  eyebrow: string;
  title: string;
  intro: string;
  section?: HomepageSection | null;
  offers: string[];
  occasions: Occasion[];
  type: "evenement" | "entreprise";
  productSlug?: string;
  allowUpload: boolean;
  source: string;
}) {
  const media = section?.video ?? section?.media;
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page py-10 md:py-14">
          <Breadcrumbs items={[{ label: crumb }]} />
          <div className="mt-10 grid items-center gap-12 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className="eyebrow">{eyebrow}</p>
              <h1 className="display-xl mt-5">{title}</h1>
              <p className="lead mt-6 max-w-lg">{section?.body || intro}</p>
              <a href="#devis" className="btn btn-primary mt-10">Demander un devis</a>
            </div>
            <div className="relative aspect-[4/5] overflow-hidden md:col-span-5 md:col-start-8">
              {media ? (
                <MediaImage media={media} sizes="(min-width: 768px) 40vw, 100vw" priority />
              ) : (
                <div className="flex size-full items-center justify-center bg-powder/30" aria-hidden>
                  <div className="relative w-2/3">
                    <MacaronArt shell="#C9A86A" className="w-full" />
                    <MacaronArt shell="#E9C4C4" className="-mt-[38%] w-full" />
                    <MacaronArt shell="#B9C7A1" className="-mt-[38%] w-full" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      {offers.length ? (
        <section className="border-y border-line bg-ivory py-16 md:py-20">
          <div className="container-page">
            <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
              {offers.map((o, i) => (
                <li key={o} className="bg-ivory p-8">
                  <span className="font-display text-xl italic text-champagne-deep">{String(i + 1).padStart(2, "0")}</span>
                  <p className="mt-3 font-display text-[1.7rem]">{o}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <section id="devis" className="scroll-mt-28 py-20 md:py-28">
        <div className="container-page grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">Sur mesure</p>
            <h2 className="display-md mt-4">Demande de devis</h2>
            <p className="mt-4 text-cocoa-soft">Décrivez votre projet : nous revenons vers vous avec une proposition personnalisée.</p>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <QuoteForm type={type} eventTypes={occasions.map((o) => o.name)} productSlug={productSlug} allowUpload={allowUpload} source={source} />
          </div>
        </div>
      </section>
    </>
  );
}
