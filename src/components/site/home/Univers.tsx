import Link from "next/link";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Category, HomepageSection } from "@/lib/types";

const TINTS = ["#E9C4C4", "#B9C7A1", "#C9A86A", "#D9B8A6"];

export function Univers({ section, categories }: { section: HomepageSection; categories: Category[] }) {
  const roots = categories.filter((c) => !c.parent_id).slice(0, 4);
  if (!roots.length) return null;
  return (
    <section className="container-page py-20 md:py-28" aria-labelledby="univers-title">
      <SectionHeading eyebrow={section.eyebrow} title={section.title ?? "Nos univers"} subtitle={section.subtitle} />
      <span id="univers-title" className="sr-only">{section.title}</span>
      <ul className={`mt-12 grid gap-4 md:gap-6 ${roots.length === 1 ? "" : roots.length === 2 ? "md:grid-cols-2" : "md:grid-cols-12"}`}>
        {roots.map((c, i) => {
          const span = roots.length >= 3 ? (i === 0 ? "md:col-span-7 md:row-span-2" : roots.length === 3 ? "md:col-span-5" : i === 1 ? "md:col-span-5" : "md:col-span-5 md:col-start-8") : "";
          return (
            <Reveal as="li" key={c.id} delay={i * 0.08} className={span}>
              <Link href={`/categories/${c.slug}`} className="group relative block h-full min-h-[22rem] overflow-hidden bg-ivory md:min-h-[26rem]">
                {c.cover ? (
                  <MediaImage media={c.cover} sizes="(min-width: 768px) 55vw, 100vw" className="transition-transform duration-[1.4s] group-hover:scale-[1.04]" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center" style={{ background: `color-mix(in srgb, ${TINTS[i % 4]} 30%, #FFFDF9)` }}>
                    <MacaronArt shell={TINTS[i % 4]} className="w-2/5 max-w-56" />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cocoa/70 to-transparent p-6 pt-24 text-ivory md:p-8">
                  <h3 className="text-[2rem] md:text-[2.4rem]">{c.name}</h3>
                  <span className="mt-2 inline-block text-[0.7rem] uppercase tracking-[0.22em] text-ivory/90">Découvrir</span>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
