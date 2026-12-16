import Link from "next/link";
import { ProductActions } from "@/components/site/ProductActions";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductGallery } from "@/components/site/ProductGallery";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { JsonLd } from "@/components/ui/JsonLd";
import { SITE_URL } from "@/lib/env";
import { AVAILABILITY_LABEL } from "@/lib/format";
import { productJsonLd } from "@/lib/seo";
import type { GiftBox, ProductCard as P, Settings } from "@/lib/types";

export function ProductView({
  product,
  related,
  boxes,
  settings,
  hasStores,
  preview,
}: {
  product: P;
  related: P[];
  boxes: GiftBox[];
  settings: Settings;
  hasStores: boolean;
  preview?: boolean;
}) {
  const tint = product.flavors[0]?.color_hex ?? "#E9C4C4";
  const whatsapp = settings.features.whatsapp_button && settings.contact.whatsapp ? settings.contact.whatsapp : null;
  const quoteHref = settings.features.events
    ? `/evenements?produit=${product.slug}#devis`
    : `/contact?produit=${product.slug}&objet=devis`;
  const facts: [string, string][] = [
    ["Saveurs", product.flavors.map((f) => f.name).join(", ")],
    ["Nombre de pièces", product.piece_count ? String(product.piece_count) : ""],
    ["Format", product.format ?? ""],
    ["Poids", product.weight_grams ? `${product.weight_grams} g` : ""],
    ["Collection", product.collections.map((c) => c.name).join(", ")],
    ["Occasions", product.occasions.map((o) => o.name).join(", ")],
    ["Disponibilité", AVAILABILITY_LABEL[product.availability]],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <article>
      <div className="container-page py-10 md:py-14">
        <Breadcrumbs
          items={[
            { label: "Catalogue", href: "/catalogue" },
            ...(product.category ? [{ label: product.category.name, href: `/categories/${product.category.slug}` }] : []),
            { label: product.name },
          ]}
        />
        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <ProductGallery images={product.images.map((i) => i.media)} name={product.name} tint={tint} />
          </div>
          <div className="lg:col-span-5 lg:pt-4">
            {product.category ? <p className="eyebrow">{product.category.name}</p> : null}
            <h1 className="display-lg mt-3">{product.name}</h1>
            {product.flavors.length ? (
              <ul className="mt-5 flex flex-wrap gap-3" aria-label="Saveurs">
                {product.flavors.map((f) => (
                  <li key={f.id} className="flex items-center gap-2 text-sm">
                    <span className="size-3 rounded-full border border-cocoa/10" style={{ background: f.color_hex ?? "#E9C4C4" }} aria-hidden />
                    {f.name}
                  </li>
                ))}
              </ul>
            ) : null}
            {product.short_description ? <p className="lead mt-6">{product.short_description}</p> : null}
            <div className="mt-8 border-t border-line pt-8">
              <ProductActions
                productName={product.name}
                productSlug={product.slug}
                basePrice={product.price_millimes}
                variants={product.variants}
                showPrices={settings.ordering.show_prices}
                whatsapp={whatsapp}
                whatsappTemplate={settings.contact.whatsapp_message}
                quoteHref={quoteHref}
                hasStores={hasStores}
                url={`${SITE_URL}/produits/${product.slug}`}
              />
            </div>
            {settings.ordering.summary ? (
              <p className="mt-8 border-l-2 border-champagne pl-4 text-sm text-cocoa-soft">{settings.ordering.summary}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-20 grid gap-12 border-t border-line pt-14 md:grid-cols-12">
          {product.description ? (
            <div className="md:col-span-7">
              <h2 className="text-[2rem]">Description</h2>
              <p className="prose-mbm mt-5 text-cocoa-soft">{product.description}</p>
            </div>
          ) : null}
          {facts.length ? (
            <div className={product.description ? "md:col-span-4 md:col-start-9" : "md:col-span-6"}>
              <h2 className="text-[2rem]">Informations</h2>
              <dl className="mt-5 divide-y divide-line border-y border-line text-sm">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-3">
                    <dt className="text-cocoa-soft">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-cocoa-soft">
                Pour toute question sur la composition ou les allergènes, <Link href="/contact" className="underline">contactez-nous</Link>.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {boxes.length ? (
        <section className="bg-ivory py-16">
          <div className="container-page">
            <h2 className="display-md">Pour l&apos;offrir</h2>
            <ul className="mt-8 flex flex-wrap gap-3">
              {boxes.slice(0, 6).map((b) => (
                <li key={b.id}>
                  <Link href={`/coffrets#${b.slug}`} className="inline-block border border-line bg-cream px-5 py-3 hover:border-cocoa">
                    <span className="font-display text-xl">{b.name}</span>
                    <span className="ml-3 text-sm text-cocoa-soft">{b.capacity} macarons</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {related.length ? (
        <section className="container-page py-20">
          <h2 className="display-md">Vous aimerez aussi</h2>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
            {related.map((p) => <li key={p.id}><ProductCard product={p} showPrices={settings.ordering.show_prices} /></li>)}
          </ul>
        </section>
      ) : null}

      {!preview ? <JsonLd data={productJsonLd(product, settings.identity.brand_name)} /> : null}
    </article>
  );
}

export function relatedProducts(product: P, all: P[], n = 4) {
  const score = (p: P) =>
    (p.category?.id && p.category.id === product.category?.id ? 3 : 0) +
    p.flavors.filter((f) => product.flavors.some((x) => x.id === f.id)).length +
    p.collections.filter((c) => product.collections.some((x) => x.id === c.id)).length * 2;
  return all
    .filter((p) => p.id !== product.id)
    .map((p) => [p, score(p)] as const)
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([p]) => p);
}
