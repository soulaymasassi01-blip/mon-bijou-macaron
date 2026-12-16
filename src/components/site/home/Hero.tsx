import Link from "next/link";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import type { HomepageSection } from "@/lib/types";

function Ctas({ s, light }: { s: HomepageSection; light?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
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
    // Mise en page de la maquette : texte sur fond aqua à gauche, photo à droite
    return (
      <section aria-labelledby="hero-title" className="grid bg-pistachio md:min-h-[min(42.5rem,calc(100svh-6rem))] md:grid-cols-[5fr_7fr]">
        <div className="flex flex-col justify-center gap-6 px-4 pb-11 pt-8 md:py-16 md:pe-[clamp(1rem,4vw,4rem)] md:ps-[max(1rem,calc((100vw-72.5rem)/2))] md:pt-24">
          {section.eyebrow ? <p className="eyebrow animate-rise">{section.eyebrow}</p> : null}
          <h1 id="hero-title" className="display-xl animate-rise [animation-delay:120ms]">{section.title}</h1>
          {section.subtitle ? <p className="max-w-[38ch] text-[1.1875rem] animate-rise [animation-delay:240ms]">{section.subtitle}</p> : null}
          <div className="animate-rise [animation-delay:360ms]"><Ctas s={section} /></div>
        </div>
        <figure className="relative order-first h-[min(52svh,26rem)] md:order-none md:h-auto">
          <MediaImage media={media} sizes="(min-width: 768px) 58vw, 100vw" priority />
        </figure>
      </section>
    );
  }
  // Composition éditoriale sans photographie (en attendant les visuels officiels)
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-pistachio">
      <div className="container-page grid min-h-[82svh] items-center gap-12 py-14 md:grid-cols-12 md:py-20">
        <div className="md:col-span-7">
          {section.eyebrow ? <p className="eyebrow animate-rise">{section.eyebrow}</p> : null}
          <h1 id="hero-title" className="display-xl mt-6 animate-rise [animation-delay:120ms]">
            {renderAccent(section.title ?? "")}
          </h1>
          {section.subtitle ? <p className="lead mt-7 max-w-lg animate-rise [animation-delay:240ms]">{section.subtitle}</p> : null}
          <div className="mt-10 animate-rise [animation-delay:360ms]"><Ctas s={section} /></div>
        </div>
        <div className="relative md:col-span-5" aria-hidden>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
            <div className="absolute inset-x-6 inset-y-0 rounded-t-full border border-champagne" />
            <div className="absolute inset-x-10 bottom-0 top-4 rounded-t-full bg-powder/70" />
            <MacaronArt shell="#F0A3AE" filling="#FFFFFF" className="absolute left-[16%] top-[12%] w-[62%] -rotate-6 animate-rise [animation-delay:200ms]" />
            <MacaronArt shell="#B9C24A" filling="#FFF8E4" className="absolute left-[30%] top-[40%] w-[56%] rotate-3 animate-rise [animation-delay:340ms]" />
            <MacaronArt shell="#A678AD" filling="#FFFFFF" className="absolute left-[10%] top-[64%] w-[50%] -rotate-2 animate-rise [animation-delay:480ms]" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Met en couleur la fin du titre après la première virgule : « Chaque macaron, *un petit bijou.* » */
function renderAccent(title: string) {
  const i = title.indexOf(",");
  if (i < 0) return title;
  return (
    <>
      {title.slice(0, i + 1)}
      <br />
      <em className="not-italic text-rose-deep">{title.slice(i + 1).trim()}</em>
    </>
  );
}
