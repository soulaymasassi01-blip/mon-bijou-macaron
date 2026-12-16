import { StoreCard } from "@/components/site/StoreCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { HomepageSection, Store } from "@/lib/types";

export function StoresSection({ section, stores }: { section: HomepageSection; stores: Store[] }) {
  if (!stores.length) return null;
  return (
    <section className="border-t border-line bg-ivory py-20 md:py-28" aria-label={section.title ?? "Boutiques"}>
      <div className="container-page">
        <SectionHeading
          eyebrow={section.eyebrow}
          title={section.title ?? "Nos boutiques"}
          subtitle={section.subtitle}
          cta={section.cta_label && section.cta_href ? { label: section.cta_label, href: section.cta_href } : null}
        />
        <ul className="mt-12 grid gap-10 md:grid-cols-2">
          {stores.map((s) => (
            <li key={s.id}><StoreCard store={s} compact /></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
