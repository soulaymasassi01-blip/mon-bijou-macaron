import { InstagramIcon as Instagram } from "@/components/ui/InstagramIcon";
import { MediaImage } from "@/components/ui/MediaImage";
import type { HomepageSection, InstagramPost } from "@/lib/types";

export function InstagramSection({ section, posts, profileUrl }: { section: HomepageSection; posts: InstagramPost[]; profileUrl: string }) {
  const href = section.cta_href || profileUrl;
  return (
    <section className="py-20 md:py-28" aria-labelledby="insta-title">
      <div className="container-page text-center">
        {section.eyebrow ? <p className="eyebrow">{section.eyebrow}</p> : null}
        <h2 id="insta-title" className="display-md mt-4">{section.title}</h2>
        {section.subtitle ? <p className="lead mx-auto mt-4 max-w-xl">{section.subtitle}</p> : null}
      </div>
      {posts.length ? (
        <ul className="mt-12 grid grid-cols-2 gap-1 md:grid-cols-4 md:gap-2">
          {posts.map((p) => (
            <li key={p.id} className="group relative aspect-square overflow-hidden bg-ivory">
              <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Voir la publication Instagram${p.caption ? ` : ${p.caption.slice(0, 80)}` : ""}`}>
                {p.media ? <MediaImage media={p.media} sizes="(min-width: 768px) 25vw, 50vw" className="transition-transform duration-[1.2s] group-hover:scale-105" /> : null}
                <span className="absolute inset-0 flex items-center justify-center bg-cocoa/0 text-ivory opacity-0 transition-all duration-500 group-hover:bg-cocoa/35 group-hover:opacity-100">
                  <Instagram className="size-6" strokeWidth={1.3} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {href ? (
        <div className="mt-10 text-center">
          <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
            <Instagram className="size-4" strokeWidth={1.4} aria-hidden />
            {section.cta_label || "Voir le compte Instagram"}
          </a>
        </div>
      ) : null}
    </section>
  );
}
