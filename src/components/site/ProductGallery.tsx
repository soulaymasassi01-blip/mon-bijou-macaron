"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import type { Media } from "@/lib/types";

export function ProductGallery({ images, name, tint }: { images: Media[]; name: string; tint: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % images.length);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + images.length) % images.length);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [zoom, images.length]);

  if (!images.length) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center" style={{ background: `color-mix(in srgb, ${tint} 22%, #FFFFFF)` }}>
        <MacaronArt shell={tint} className="w-1/2" title={`Illustration — photographie de « ${name} » à venir`} />
      </div>
    );
  }
  const current = images[index];
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {images.length > 1 ? (
        <ul className="flex gap-2 overflow-x-auto md:w-20 md:flex-col" aria-label="Miniatures">
          {images.map((m, i) => (
            <li key={m.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Afficher l'image ${i + 1}`}
                aria-current={i === index}
                className={`relative block size-16 overflow-hidden border md:size-20 ${i === index ? "border-cocoa" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <MediaImage media={m} sizes="80px" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="relative flex-1">
        <button
          type="button"
          className="group relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-ivory"
          onClick={() => setZoom(true)}
          aria-label="Agrandir l'image"
        >
          <MediaImage media={current} sizes="(min-width: 1024px) 50vw, 100vw" priority />
          <span className="absolute bottom-3 right-3 flex size-10 items-center justify-center bg-ivory/90 opacity-80 transition-opacity group-hover:opacity-100">
            <ZoomIn className="size-4" strokeWidth={1.4} aria-hidden />
          </span>
        </button>
      </div>

      {zoom ? (
        <div role="dialog" aria-modal="true" aria-label={`${name} — image ${index + 1} sur ${images.length}`} className="fixed inset-0 z-[60] flex items-center justify-center bg-cream">
          <div
            className="relative h-full w-full cursor-zoom-out overflow-hidden"
            onClick={() => setZoom(false)}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
            }}
          >
            <div className="absolute inset-0 transition-transform duration-300 md:scale-[1.6]" style={{ transformOrigin: origin }}>
              <MediaImage media={current} sizes="100vw" fit="contain" />
            </div>
          </div>
          <button type="button" className="absolute right-4 top-4 flex size-12 items-center justify-center bg-ivory" aria-label="Fermer" onClick={() => setZoom(false)} autoFocus>
            <X className="size-5" strokeWidth={1.4} />
          </button>
          {images.length > 1 ? (
            <>
              <button type="button" className="absolute left-4 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center bg-ivory" aria-label="Image précédente" onClick={() => setIndex((index - 1 + images.length) % images.length)}>
                <ChevronLeft className="size-5" strokeWidth={1.4} />
              </button>
              <button type="button" className="absolute right-4 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center bg-ivory" aria-label="Image suivante" onClick={() => setIndex((index + 1) % images.length)}>
                <ChevronRight className="size-5" strokeWidth={1.4} />
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
