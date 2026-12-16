import type { Metadata } from "next";
import Link from "next/link";
import { ArtOffrir } from "@/components/site/home/ArtOffrir";
import { CollectionsStrip } from "@/components/site/home/CollectionsStrip";
import { Editorial } from "@/components/site/home/Editorial";
import { FlavorPalette } from "@/components/site/home/FlavorPalette";
import { Hero } from "@/components/site/home/Hero";
import { InstagramSection } from "@/components/site/home/InstagramSection";
import { Selection } from "@/components/site/home/Selection";
import { StoresSection } from "@/components/site/home/StoresSection";
import { Univers } from "@/components/site/home/Univers";
import {
  getCategories, getCollections, getFlavors, getGiftBoxes, getHomepageSections, getInstagramGallery,
  getOccasions, getPublishedProducts, getSettings, getStores,
} from "@/lib/data/public";
import { SITE_URL } from "@/lib/env";
import type { HomepageSection } from "@/lib/types";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { absolute: s.seo.default_title }, alternates: { canonical: SITE_URL + "/" } };
}

const FALLBACK_HERO: HomepageSection = {
  id: "fallback", key: "hero", label: "Bannière", eyebrow: "Maison de macarons · Tunisie",
  title: "Chaque macaron, un petit bijou.", subtitle: "Des créations précieuses, des instants gourmands.", body: null,
  cta_label: "Découvrir nos créations", cta_href: "/catalogue", cta2_label: "Explorer nos coffrets", cta2_href: "/coffrets",
  media_id: null, video_media_id: null, is_visible: true, sort_order: 0, settings: {},
};

export default async function HomePage() {
  const [settings, sections, categories, products, flavors, boxes, occasions, collections, stores] = await Promise.all([
    getSettings(), getHomepageSections(), getCategories(), getPublishedProducts(), getFlavors(), getGiftBoxes(),
    getOccasions(), getCollections(), getStores(),
  ]);
  const showPrices = settings.ordering.show_prices;
  const list = sections.length ? sections : [FALLBACK_HERO];

  const render = async (s: HomepageSection) => {
    switch (s.key) {
      case "hero":
        return <Hero key={s.id} section={s} />;
      case "univers":
        return <Univers key={s.id} section={s} categories={categories} />;
      case "selection": {
        const limit = Number(s.settings?.limit ?? 8);
        const featured = products.filter((p) => p.is_featured).sort((a, b) => a.featured_order - b.featured_order).slice(0, limit);
        return <Selection key={s.id} section={s} products={featured} showPrices={showPrices} />;
      }
      case "saveurs":
        return <FlavorPalette key={s.id} flavors={flavors} title={s.title ?? "La palette des saveurs"} eyebrow={s.eyebrow} subtitle={s.subtitle} />;
      case "art_offrir":
        return <ArtOffrir key={s.id} section={s} boxes={boxes} occasions={occasions} showPrices={showPrices} />;
      case "collections":
        return <CollectionsStrip key={s.id} section={s} collections={collections} />;
      case "savoir_faire":
        return <Editorial key={s.id} section={s} />;
      case "evenements":
        return settings.features.events ? <Editorial key={s.id} section={{ ...s, cta_href: s.cta_href || "/evenements#devis" }} tone="powder" /> : null;
      case "instagram": {
        if (!settings.features.instagram_gallery && !settings.contact.instagram_url) return null;
        const posts = settings.features.instagram_gallery ? await getInstagramGallery(Number(s.settings?.limit ?? 8)) : [];
        return <InstagramSection key={s.id} section={s} posts={posts} profileUrl={settings.contact.instagram_url} />;
      }
      case "boutiques":
        return <StoresSection key={s.id} section={s} stores={stores} />;
      default:
        return <Editorial key={s.id} section={s} />;
    }
  };

  const rendered = await Promise.all(list.map(render));
  const hasCatalog = products.length > 0;

  return (
    <>
      {rendered}
      {!hasCatalog ? (
        <section className="border-t border-line py-20 text-center md:py-24">
          <div className="container-page max-w-2xl">
            <div className="facet-rule mx-auto mb-8 w-40"><span className="facet" /></div>
            <h2 className="display-md">Une envie, une occasion ?</h2>
            <p className="lead mt-4">
              Notre catalogue en ligne s&apos;enrichit en ce moment. Écrivez-nous : nous vous répondons avec plaisir.
            </p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/contact" className="btn btn-primary">Nous contacter</Link>
              {settings.contact.instagram_url ? (
                <a href={settings.contact.instagram_url} target="_blank" rel="noopener noreferrer" className="btn btn-outline">Nos créations sur Instagram</a>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
