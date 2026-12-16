"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import type { Flavor } from "@/lib/types";

/**
 * Section signature : un nuancier de macarons. Chaque pastille est un bouton
 * accessible au clavier ; la saveur active est détaillée à côté.
 */
export function FlavorPalette({ flavors, title, eyebrow, subtitle }: { flavors: Flavor[]; title: string; eyebrow?: string | null; subtitle?: string | null }) {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  if (!flavors.length) return null;
  const f = flavors[active];
  const color = f.color_hex ?? "#E9C4C4";

  return (
    <section
      aria-labelledby="palette-title"
      className="relative overflow-hidden py-20 transition-colors duration-700 md:py-28"
      style={{ background: `color-mix(in srgb, ${color} 18%, #FBF6EF)` }}
    >
      <div className="container-page grid gap-12 md:grid-cols-12 md:items-center">
        <div className="md:col-span-5">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2 id="palette-title" className="display-md mt-4">{title}</h2>
          {subtitle ? <p className="lead mt-4">{subtitle}</p> : null}

          <div className="relative mt-10 min-h-[14rem]" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={f.id}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.45 }}
              >
                <p className="flex items-center gap-3 text-[0.72rem] uppercase tracking-[0.22em] text-cocoa-soft">
                  <span className="inline-block size-3 rounded-full border border-cocoa/10" style={{ background: color }} />
                  {String(active + 1).padStart(2, "0")} / {String(flavors.length).padStart(2, "0")}
                </p>
                <h3 className="mt-3 text-[2.6rem] italic md:text-[3.2rem]">{f.name}</h3>
                {f.description ? <p className="mt-3 max-w-md text-cocoa-soft">{f.description}</p> : null}
                {!f.is_available ? <p className="mt-3 text-sm text-rose-deep">Momentanément indisponible</p> : null}
                {f.allergens_verified && f.allergens_info ? (
                  <p className="mt-4 text-xs text-cocoa-soft"><span className="uppercase tracking-[0.16em]">Allergènes :</span> {f.allergens_info}</p>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
          <Link href="/saveurs" className="link-underline mt-6 inline-block pb-1 text-[0.74rem] uppercase tracking-[0.2em]">Toutes les saveurs</Link>
        </div>

        <div className="md:col-span-7">
          <div className="relative mx-auto mb-10 aspect-square w-56 md:w-72" aria-hidden>
            <AnimatePresence mode="wait">
              <motion.div
                key={f.id}
                className="absolute inset-0"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, rotate: -4 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.55, ease: [0.22, 0.61, 0.36, 1] }}
              >
                {f.media ? (
                  <div className="relative size-full overflow-hidden rounded-full">
                    <MediaImage media={f.media} sizes="288px" />
                  </div>
                ) : (
                  <MacaronArt shell={color} className="size-full" />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <div role="radiogroup" aria-label="Choisir une saveur" className="flex flex-wrap justify-center gap-3 md:gap-4">
            {flavors.map((fl, i) => (
              <button
                key={fl.id}
                type="button"
                role="radio"
                aria-checked={i === active}
                aria-label={fl.name}
                onClick={() => setActive(i)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % flavors.length); }
                  if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); setActive((active - 1 + flavors.length) % flavors.length); }
                }}
                tabIndex={i === active ? 0 : -1}
                className="group flex flex-col items-center gap-2"
              >
                <span
                  className={`block size-12 rounded-full border transition-transform duration-300 md:size-14 ${i === active ? "scale-110 border-cocoa" : "border-cocoa/10 group-hover:scale-105"}`}
                  style={{ background: fl.color_hex ?? "#E9C4C4" }}
                />
                <span className={`max-w-20 text-center text-[0.64rem] uppercase leading-tight tracking-[0.12em] ${i === active ? "text-cocoa" : "text-cocoa-soft"}`}>{fl.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
