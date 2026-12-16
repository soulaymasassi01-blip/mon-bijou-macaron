import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { HomepageSection, ProductCard as P } from "@/lib/types";

export function Selection({ section, products, showPrices }: { section: HomepageSection; products: P[]; showPrices: boolean }) {
  if (!products.length) return null;
  return (
    <section className="bg-ivory py-20 md:py-28" aria-label={section.title ?? "Sélection"}>
      <div className="container-page">
        <SectionHeading
          eyebrow={section.eyebrow}
          title={section.title ?? "Notre sélection"}
          subtitle={section.subtitle}
          cta={section.cta_label && section.cta_href ? { label: section.cta_label, href: section.cta_href } : null}
        />
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
          {products.map((p, i) => (
            <Reveal as="li" key={p.id} delay={(i % 4) * 0.06}>
              <ProductCard product={p} showPrices={showPrices} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
