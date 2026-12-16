import { Clock, MapPin, Navigation, Phone } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import { telHref } from "@/lib/format";
import type { Store } from "@/lib/types";

export function mapsHref(s: Store) {
  if (s.google_maps_url) return s.google_maps_url;
  if (s.latitude && s.longitude) return `https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`;
  const q = [s.address_line, s.city, "Tunisie"].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

export function StoreCard({ store, compact }: { store: Store; compact?: boolean }) {
  const maps = mapsHref(store);
  return (
    <article id={store.slug} className="grid scroll-mt-32 gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {store.media ? (
        <div className="relative aspect-[4/5] overflow-hidden bg-cream">
          <MediaImage media={store.media} sizes="(min-width: 768px) 20vw, 100vw" />
        </div>
      ) : null}
      <div className={store.media ? "" : "sm:col-span-2"}>
        <p className="eyebrow">{store.kind === "boutique" ? "Boutique" : store.kind === "corner" ? "Corner" : "Point de vente"}</p>
        <h3 className="mt-2 text-[2rem]">{store.name}</h3>
        <ul className="mt-5 space-y-3 text-sm">
          {store.address_line || store.city ? (
            <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.4} aria-hidden />
              <span>{[store.address_line, [store.postal_code, store.city].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</span></li>
          ) : null}
          {store.opening_hours?.length ? (
            <li className="flex gap-3"><Clock className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.4} aria-hidden />
              <span>{store.opening_hours.map((h, i) => <span key={i} className="block">{h.days} : {h.hours}</span>)}</span></li>
          ) : null}
          {store.phone ? (
            <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-champagne-deep" strokeWidth={1.4} aria-hidden />
              <a href={telHref(store.phone)} className="link-underline">{store.phone}</a></li>
          ) : null}
        </ul>
        <div className={`mt-6 flex flex-wrap gap-3 ${compact ? "" : "mt-8"}`}>
          {store.phone ? <a href={telHref(store.phone)} className="btn btn-primary !min-h-11"><Phone className="size-4" strokeWidth={1.4} aria-hidden />Appeler</a> : null}
          {maps ? (
            <a href={maps} target="_blank" rel="noopener noreferrer" className="btn btn-outline !min-h-11">
              <Navigation className="size-4" strokeWidth={1.4} aria-hidden />Itinéraire
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
