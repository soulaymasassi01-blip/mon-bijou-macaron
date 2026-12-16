import Link from "next/link";
import { ProductCard } from "@/components/site/ProductCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import { getGiftBoxes, getOccasions, getPublishedProducts, getSettings } from "@/lib/data/public";
import { AVAILABILITY_LABEL, formatPrice } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Coffrets cadeaux",
  description: "Coffrets de macarons à offrir : formats, compositions et occasions. Mon Bijou Macaron, Tunisie.",
  path: "/coffrets",
});

export default async function BoxesPage() {
  const [boxes, products, occasions, settings] = await Promise.all([getGiftBoxes(), getPublishedProducts(), getOccasions(), getSettings()]);
  const boxProducts = products.filter((p) => p.product_type === "coffret" || p.product_type === "assortiment");
  const show = settings.ordering.show_prices;
  const builder = settings.features.box_builder && boxes.some((b) => b.allow_custom_composition);
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Coffrets cadeaux" }]} />
      <header className="mt-8 grid gap-8 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <p className="eyebrow">L&apos;art d&apos;offrir</p>
          <h1 className="display-lg mt-4">Coffrets cadeaux</h1>
          <p className="lead mt-5 max-w-xl">Un écrin pour chaque attention, à offrir ou à s&apos;offrir.</p>
        </div>
        {builder ? (
          <div className="md:col-span-5 md:text-right">
            <Link href="/composer" className="btn btn-primary">Composer mon coffret</Link>
          </div>
        ) : null}
      </header>

      {occasions.length ? (
        <nav aria-label="Occasions" className="mt-10">
          <ul className="flex flex-wrap gap-2">
            {occasions.map((o) => (
              <li key={o.id}><Link href={`/catalogue?occasion=${o.slug}`} className="inline-block border border-line bg-ivory px-4 py-2 text-sm hover:border-cocoa">{o.name}</Link></li>
            ))}
          </ul>
        </nav>
      ) : null}

      {boxes.length ? (
        <ul className="mt-14 grid gap-14 md:grid-cols-2">
          {boxes.map((b) => (
            <li key={b.id} id={b.slug} className="grid scroll-mt-28 gap-6 sm:grid-cols-2">
              <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
                {b.media ? <MediaImage media={b.media} sizes="(min-width: 768px) 25vw, 50vw" /> : <div className="flex size-full items-center justify-center bg-powder/25"><MacaronArt className="w-1/2" /></div>}
              </div>
              <div className="flex flex-col">
                <h2 className="text-[2rem]">{b.name}</h2>
                <p className="mt-1 text-sm text-cocoa-soft">{b.capacity} macarons · {AVAILABILITY_LABEL[b.availability]}</p>
                {b.description ? <p className="mt-4 text-cocoa-soft">{b.description}</p> : null}
                {b.options?.length ? (
                  <ul className="mt-4 space-y-1 text-sm">
                    {b.options.map((o) => <li key={o.id}>— {o.name}{show && o.price_millimes ? ` (+ ${formatPrice(o.price_millimes)})` : ""}</li>)}
                  </ul>
                ) : null}
                <p className="mt-auto pt-6 font-display text-2xl">{(show && formatPrice(b.price_millimes)) || "Nous contacter"}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {builder && b.allow_custom_composition ? <Link href={`/composer?coffret=${b.slug}`} className="btn btn-primary !min-h-11">Composer</Link> : null}
                  <Link href={`/contact?sujet=${encodeURIComponent(`Coffret : ${b.name}`)}`} className="btn btn-outline !min-h-11">Se renseigner</Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {boxProducts.length ? (
        <section className="mt-20">
          {boxes.length ? <h2 className="display-md mb-10">Nos coffrets prêts à offrir</h2> : null}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
            {boxProducts.map((p) => <li key={p.id}><ProductCard product={p} showPrices={show} /></li>)}
          </ul>
        </section>
      ) : null}

      {!boxes.length && !boxProducts.length ? (
        <div className="mt-14">
          <EmptyState title="Nos coffrets arrivent" text="La présentation de nos coffrets est en préparation. Contactez-nous pour toute demande." action={{ label: "Nous contacter", href: "/contact" }} />
        </div>
      ) : null}
    </div>
  );
}
