import Link from "next/link";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import { AVAILABILITY_LABEL, formatPrice } from "@/lib/format";
import type { ProductCard as P } from "@/lib/types";

export function PriceLabel({ millimes, showPrices = true, className }: { millimes: number | null; showPrices?: boolean; className?: string }) {
  const price = showPrices ? formatPrice(millimes) : null;
  return <span className={className}>{price ?? "Nous contacter"}</span>;
}

export function ProductCard({ product, showPrices = true, priority }: { product: P; showPrices?: boolean; priority?: boolean }) {
  const [first, second] = product.images;
  const tint = product.flavors[0]?.color_hex ?? "#E9C4C4";
  const details = [
    product.piece_count ? `${product.piece_count} pièce${product.piece_count > 1 ? "s" : ""}` : null,
    product.format && !product.piece_count ? product.format : null,
  ].filter(Boolean);
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
        {first ? (
          <>
            <MediaImage
              media={first.media}
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw"
              priority={priority}
              className="transition-transform duration-[1.2s] ease-[var(--ease-soft)] group-hover:scale-[1.04]"
            />
            {second ? (
              <MediaImage
                media={second.media}
                sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw"
                className="opacity-0 transition-opacity duration-700 group-hover:opacity-100"
              />
            ) : null}
          </>
        ) : (
          <div className="flex size-full items-center justify-center" style={{ background: `color-mix(in srgb, ${tint} 22%, #FFFDF9)` }}>
            <MacaronArt shell={tint} className="w-1/2 transition-transform duration-700 group-hover:-translate-y-1" />
          </div>
        )}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_new ? <span className="bg-ivory/95 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.18em]">Nouveauté</span> : null}
          {product.availability !== "disponible" ? (
            <span className="bg-cocoa/85 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-ivory">{AVAILABILITY_LABEL[product.availability]}</span>
          ) : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col pt-4">
        {product.category ? <p className="eyebrow !text-[0.64rem]">{product.category.name}</p> : null}
        <h3 className="mt-1.5 text-[1.55rem] leading-tight">
          <Link href={`/produits/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        {product.flavors.length ? (
          <p className="mt-1 line-clamp-1 text-sm text-cocoa-soft">{product.flavors.map((f) => f.name).join(" · ")}</p>
        ) : null}
        <div className="mt-auto flex items-baseline justify-between gap-3 pt-3 text-sm">
          <span className="text-cocoa-soft">{details.join(" · ")}</span>
          <PriceLabel millimes={product.price_millimes} showPrices={showPrices} className="font-medium tabular-nums" />
        </div>
        <span className="mt-3 text-[0.7rem] uppercase tracking-[0.2em] text-rose-deep">Découvrir</span>
      </div>
    </article>
  );
}
