import Link from "next/link";
import { MediaImage } from "@/components/ui/MediaImage";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatDate } from "@/lib/format";
import type { Collection, HomepageSection } from "@/lib/types";

export function CollectionsStrip({ section, collections }: { section: HomepageSection; collections: Collection[] }) {
  if (!collections.length) return null;
  const [main, ...rest] = collections;
  return (
    <section className="bg-cocoa py-20 text-ivory md:py-28" aria-label={section.title ?? "Collections"}>
      <div className="container-page">
        <div className="[&_.eyebrow]:!text-champagne [&_.lead]:!text-ivory/75">
          <SectionHeading
            eyebrow={section.eyebrow}
            title={section.title ?? "Collections"}
            subtitle={section.subtitle}
            cta={section.cta_label && section.cta_href ? { label: section.cta_label, href: section.cta_href } : null}
          />
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-12">
          <Link href={`/collections/${main.slug}`} className="group relative block min-h-[26rem] overflow-hidden bg-ivory/5 md:col-span-8">
            {main.banner ? <MediaImage media={main.banner} sizes="(min-width: 768px) 66vw, 100vw" className="transition-transform duration-[1.4s] group-hover:scale-[1.03]" /> : null}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cocoa/80 to-transparent p-8 pt-28">
              {main.ends_at ? <p className="eyebrow !text-champagne">Jusqu&apos;au {formatDate(main.ends_at)}</p> : null}
              <h3 className="mt-2 text-[2.6rem]">{main.name}</h3>
              {main.description ? <p className="mt-2 max-w-lg text-ivory/80">{main.description}</p> : null}
            </div>
          </Link>
          {rest.length ? (
            <ul className="flex flex-col gap-6 md:col-span-4">
              {rest.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Link href={`/collections/${c.slug}`} className="block border-t border-ivory/20 pt-5 hover:text-powder">
                    <h3 className="text-[1.8rem]">{c.name}</h3>
                    {c.description ? <p className="mt-1 line-clamp-2 text-sm text-ivory/70">{c.description}</p> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
