import Link from "next/link";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import { Reveal } from "@/components/ui/Reveal";
import { formatPrice } from "@/lib/format";
import type { GiftBox, HomepageSection, Occasion } from "@/lib/types";

export function ArtOffrir({
  section,
  boxes,
  occasions,
  showPrices,
}: {
  section: HomepageSection;
  boxes: GiftBox[];
  occasions: Occasion[];
  showPrices: boolean;
}) {
  if (!boxes.length && !occasions.length) return null;
  return (
    <section className="py-20 md:py-28" aria-labelledby="offrir-title">
      <div className="container-page grid gap-14 md:grid-cols-12">
        <div className="md:col-span-4 md:pt-4">
          {section.eyebrow ? <p className="eyebrow">{section.eyebrow}</p> : null}
          <h2 id="offrir-title" className="display-md mt-4">{section.title}</h2>
          {section.subtitle ? <p className="lead mt-4">{section.subtitle}</p> : null}
          {occasions.length ? (
            <div className="mt-10">
              <p className="text-[0.7rem] uppercase tracking-[0.2em] text-cocoa-soft">Par occasion</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {occasions.map((o) => (
                  <li key={o.id}>
                    <Link href={`/catalogue?occasion=${o.slug}`} className="inline-block border border-line bg-ivory px-4 py-2 text-sm transition-colors hover:border-cocoa">
                      {o.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {section.cta_label && section.cta_href ? (
            <Link href={section.cta_href} className="btn btn-outline mt-10">{section.cta_label}</Link>
          ) : null}
        </div>
        {boxes.length ? (
          <ul className="grid gap-6 sm:grid-cols-2 md:col-span-8">
            {boxes.slice(0, 4).map((b, i) => (
              <Reveal as="li" key={b.id} delay={i * 0.08} className={i % 2 === 1 ? "sm:mt-16" : ""}>
                <Link href={`/coffrets#${b.slug}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
                    {b.media ? (
                      <MediaImage media={b.media} sizes="(min-width: 768px) 30vw, 100vw" className="transition-transform duration-[1.2s] group-hover:scale-[1.04]" />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-powder/30"><MacaronArt className="w-1/2" /></div>
                    )}
                  </div>
                  <h3 className="mt-4 text-[1.7rem]">{b.name}</h3>
                  <p className="mt-1 text-sm text-cocoa-soft">
                    {b.capacity} macarons · {(showPrices && formatPrice(b.price_millimes)) || "Nous contacter"}
                  </p>
                </Link>
              </Reveal>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
