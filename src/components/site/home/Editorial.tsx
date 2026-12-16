import Link from "next/link";
import { MediaImage } from "@/components/ui/MediaImage";
import type { HomepageSection } from "@/lib/types";

/** Bloc éditorial (savoir-faire, événements) : texte + visuel optionnel, mise en page asymétrique. */
export function Editorial({ section, tone = "light", anchor }: { section: HomepageSection; tone?: "light" | "powder"; anchor?: string }) {
  if (!section.title && !section.body) return null;
  const media = section.video ?? section.media;
  return (
    <section id={anchor} className={tone === "powder" ? "bg-powder/30 py-20 md:py-28" : "py-20 md:py-28"}>
      <div className={`container-page grid items-center gap-12 ${media ? "md:grid-cols-12" : ""}`}>
        {media ? (
          <div className="relative aspect-[4/5] overflow-hidden md:col-span-5">
            <MediaImage media={media} sizes="(min-width: 768px) 40vw, 100vw" />
          </div>
        ) : null}
        <div className={media ? "md:col-span-6 md:col-start-7" : "mx-auto max-w-3xl text-center"}>
          {section.eyebrow ? <p className="eyebrow">{section.eyebrow}</p> : null}
          <h2 className="display-md mt-4">{section.title}</h2>
          {section.subtitle ? <p className="lead mt-4">{section.subtitle}</p> : null}
          {section.body ? <p className="prose-mbm mt-6 text-cocoa-soft">{section.body}</p> : null}
          {section.cta_label && section.cta_href ? (
            <Link href={section.cta_href} className="btn btn-primary mt-10">{section.cta_label}</Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
