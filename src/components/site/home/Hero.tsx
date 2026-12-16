import Link from "next/link";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import type { HomepageSection } from "@/lib/types";

function Ctas({ s, light }: { s: HomepageSection; light?: boolean }) {
  return (
    <div className="mt-10 flex flex-col gap-3 sm:flex-row">
      {s.cta_label && s.cta_href ? (
        <Link href={s.cta_href} className={light ? "btn btn-light" : "btn btn-primary"}>{s.cta_label}</Link>
      ) : null}
      {s.cta2_label && s.cta2_href ? (
        <Link href={s.cta2_href} className={light ? "btn btn-outline !border-ivory !text-ivory hover:!bg-ivory hover:!text-cocoa" : "btn btn-outline"}>
          {s.cta2_label}
        </Link>
      ) : null}
    </div>
  );
}

export function Hero({ section }: { section: HomepageSection }) {
  const media = section.video ?? section.media;
  if (media) {
    return (
      <section aria-labelledby="hero-title" className="relative isolate min-h-[88svh] overflow-hidden bg-cocoa text-ivory">
        <div className="absolute inset-0 -z-10">
          <MediaImage media={media} sizes="100vw" priority className="opacity-90" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(59,38,33,0.05)_30%,rgba(59,38,33,0.62))]" />
        </div>
        <div className="container-page flex min-h-[88svh] flex-col justify-end pb-16 md:pb-24">
          {section.eyebrow ? <p className="eyebrow !text-champagne animate-rise">{section.eyebrow}</p> : null}
          <h1 id="hero-title" className="display-xl mt-5 max-w-4xl animate-rise [animation-delay:120ms]">{section.title}</h1>
          {section.subtitle ? <p className="mt-6 max-w-xl text-lg text-ivory/85 animate-rise [animation-delay:240ms]">{section.subtitle}</p> : null}
          <div className="animate-rise [animation-delay:360ms]"><Ctas s={section} light /></div>
        </div>
      </section>
    );
  }
  // Composition éditoriale sans photographie (en attendant les visuels officiels)
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div className="container-page grid min-h-[82svh] items-center gap-12 py-14 md:grid-cols-12 md:py-20">
        <div className="md:col-span-7">
          {section.eyebrow ? <p className="eyebrow animate-rise">{section.eyebrow}</p> : null}
          <h1 id="hero-title" className="display-xl mt-6 animate-rise [animation-delay:120ms]">
            {renderAccent(section.title ?? "")}
          </h1>
          {section.subtitle ? <p className="lead mt-7 max-w-lg animate-rise [animation-delay:240ms]">{section.subtitle}</p> : null}
          <div className="animate-rise [animation-delay:360ms]"><Ctas s={section} /></div>
        </div>
        <div className="relative md:col-span-5" aria-hidden>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
            <div className="absolute inset-x-6 inset-y-0 rounded-t-full border border-champagne/60" />
            <div className="absolute inset-x-10 bottom-0 top-4 rounded-t-full bg-powder/35" />
            <MacaronArt shell="#E9C4C4" filling="#FFFDF9" className="absolute left-[16%] top-[12%] w-[62%] -rotate-6 animate-rise [animation-delay:200ms]" />
            <MacaronArt shell="#B9C7A1" filling="#FBF6EF" className="absolute left-[30%] top-[40%] w-[56%] rotate-3 animate-rise [animation-delay:340ms]" />
            <MacaronArt shell="#C9A86A" filling="#FFFDF9" className="absolute left-[10%] top-[64%] w-[50%] -rotate-2 animate-rise [animation-delay:480ms]" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Met en italique la fin du titre après la première virgule : « Chaque macaron, *un petit bijou.* » */
function renderAccent(title: string) {
  const i = title.indexOf(",");
  if (i < 0) return title;
  return (
    <>
      {title.slice(0, i + 1)}
      <br />
      <em className="text-rose-deep">{title.slice(i + 1).trim()}</em>
    </>
  );
}
