"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/site/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { filterProducts, piecesBucket, type CatalogFilters } from "@/lib/catalog";
import { parsePriceToMillimes } from "@/lib/format";
import type { ProductCard as P } from "@/lib/types";

type Option = { value: string; label: string };
const PAGE = 12;
const PIECES_LABEL: Record<string, string> = { "1-6": "1 à 6 pièces", "7-12": "7 à 12 pièces", "13-24": "13 à 24 pièces", "25+": "25 pièces et plus" };
const SORTS: Option[] = [
  { value: "selection", label: "Sélection de la maison" },
  { value: "nouveautes", label: "Nouveautés" },
  { value: "prix-asc", label: "Prix croissant" },
  { value: "prix-desc", label: "Prix décroissant" },
  { value: "alpha", label: "Ordre alphabétique" },
];

export function CatalogBrowser({
  products,
  categories,
  categoryTree,
  showPrices,
  lockedCategory,
}: {
  products: P[];
  categories: Option[];
  categoryTree: [string, string[]][];
  showPrices: boolean;
  lockedCategory?: string;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [visible, setVisible] = useState(PAGE);

  const filters: CatalogFilters = useMemo(() => ({
    q: params.get("q") ?? "",
    categorie: lockedCategory ?? params.get("categorie") ?? "",
    saveur: params.get("saveur") ?? "",
    collection: params.get("collection") ?? "",
    occasion: params.get("occasion") ?? "",
    pieces: params.get("pieces") ?? "",
    prixMin: parsePriceToMillimes(params.get("min")) || null,
    prixMax: parsePriceToMillimes(params.get("max")) || null,
    tri: (params.get("tri") as CatalogFilters["tri"]) || "selection",
  }), [params, lockedCategory]);

  // Facettes calculées à partir des données réellement disponibles
  const facets = useMemo(() => {
    const uniq = <T extends { slug: string; name: string }>(arr: T[]) =>
      [...new Map(arr.map((x) => [x.slug, { value: x.slug, label: x.name }])).values()].sort((a, b) => a.label.localeCompare(b.label, "fr"));
    const pieces = [...new Set(products.map((p) => piecesBucket(p.piece_count)).filter(Boolean) as string[])];
    return {
      flavors: uniq(products.flatMap((p) => p.flavors)),
      collections: uniq(products.flatMap((p) => p.collections)),
      occasions: uniq(products.flatMap((p) => p.occasions)),
      pieces: ["1-6", "7-12", "13-24", "25+"].filter((b) => pieces.includes(b)).map((b) => ({ value: b, label: PIECES_LABEL[b] })),
      hasPrices: showPrices && products.some((p) => p.price_millimes != null),
    };
  }, [products, showPrices]);

  const tree = useMemo(() => new Map(categoryTree), [categoryTree]);
  const results = useMemo(() => filterProducts(products, filters, tree), [products, filters, tree]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    setVisible(PAGE);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const reset = () => {
    setVisible(PAGE);
    router.replace(pathname, { scroll: false });
  };
  const activeCount = ["categorie", "saveur", "collection", "occasion", "pieces", "min", "max", "q"].filter(
    (k) => params.get(k) && !(k === "categorie" && lockedCategory),
  ).length;

  const filterPanel = (
    <div className="space-y-8">
      <div>
        <label htmlFor="cat-q" className="field-label">Rechercher</label>
        <input id="cat-q" type="search" className="field" placeholder="Nom, saveur…" defaultValue={filters.q}
          onChange={(e) => update("q", e.target.value)} />
      </div>
      {!lockedCategory && categories.length ? <Select id="f-cat" label="Catégorie" value={filters.categorie ?? ""} options={categories} onChange={(v) => update("categorie", v)} /> : null}
      {facets.flavors.length ? <Select id="f-saveur" label="Saveur" value={filters.saveur ?? ""} options={facets.flavors} onChange={(v) => update("saveur", v)} /> : null}
      {facets.collections.length ? <Select id="f-col" label="Collection" value={filters.collection ?? ""} options={facets.collections} onChange={(v) => update("collection", v)} /> : null}
      {facets.occasions.length ? <Select id="f-occ" label="Occasion" value={filters.occasion ?? ""} options={facets.occasions} onChange={(v) => update("occasion", v)} /> : null}
      {facets.pieces.length ? <Select id="f-pieces" label="Nombre de pièces" value={filters.pieces ?? ""} options={facets.pieces} onChange={(v) => update("pieces", v)} /> : null}
      {facets.hasPrices ? (
        <fieldset>
          <legend className="field-label">Prix (DT)</legend>
          <div className="grid grid-cols-2 gap-3">
            <input aria-label="Prix minimum en dinars" inputMode="decimal" className="field" placeholder="Min" defaultValue={params.get("min") ?? ""} onBlur={(e) => update("min", e.target.value.trim())} />
            <input aria-label="Prix maximum en dinars" inputMode="decimal" className="field" placeholder="Max" defaultValue={params.get("max") ?? ""} onBlur={(e) => update("max", e.target.value.trim())} />
          </div>
        </fieldset>
      ) : null}
      {activeCount ? (
        <button type="button" onClick={reset} className="link-underline text-[0.74rem] uppercase tracking-[0.18em]">
          Réinitialiser les filtres
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[16rem_1fr] lg:gap-14">
      <aside className="hidden lg:block" aria-label="Filtres">{filterPanel}</aside>

      <div>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <p className="text-sm text-cocoa-soft" aria-live="polite">
            {results.length} création{results.length > 1 ? "s" : ""}
          </p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setDrawer(true)} className="btn btn-outline !min-h-10 !px-4 lg:hidden">
              <SlidersHorizontal className="size-4" strokeWidth={1.4} aria-hidden /> Filtres{activeCount ? ` (${activeCount})` : ""}
            </button>
            <label htmlFor="tri" className="sr-only">Trier</label>
            <select id="tri" className="field !min-h-10 !w-auto !py-2 text-sm" value={filters.tri} onChange={(e) => update("tri", e.target.value === "selection" ? "" : e.target.value)}>
              {SORTS.filter((s) => facets.hasPrices || !s.value.startsWith("prix")).map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>

        {results.length ? (
          <>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6">
              {results.slice(0, visible).map((p, i) => (
                <li key={p.id}><ProductCard product={p} showPrices={showPrices} priority={i < 2} /></li>
              ))}
            </ul>
            {visible < results.length ? (
              <div className="mt-14 text-center">
                <button type="button" className="btn btn-outline" onClick={() => setVisible((v) => v + PAGE)}>
                  Afficher plus de créations
                </button>
                <p className="mt-3 text-xs text-cocoa-soft">{Math.min(visible, results.length)} sur {results.length}</p>
              </div>
            ) : null}
          </>
        ) : products.length ? (
          <EmptyState title="Aucune création ne correspond" text="Essayez d'élargir votre recherche ou de retirer un filtre." />
        ) : (
          <EmptyState
            title="Le catalogue arrive bientôt"
            text="Nos créations sont en cours de mise en ligne. Contactez-nous pour toute demande."
            action={{ label: "Nous contacter", href: "/contact" }}
          />
        )}
      </div>

      {drawer ? (
        <div role="dialog" aria-modal="true" aria-label="Filtres" className="fixed inset-0 z-50 flex lg:hidden">
          <button type="button" aria-label="Fermer les filtres" className="flex-1 bg-cocoa/30" onClick={() => setDrawer(false)} />
          <div className="flex w-[88%] max-w-sm flex-col bg-cream">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-display text-2xl">Filtres</p>
              <button type="button" className="flex size-11 items-center justify-center" aria-label="Fermer" onClick={() => setDrawer(false)} autoFocus>
                <X className="size-5" strokeWidth={1.4} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
            <div className="border-t border-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <button type="button" className="btn btn-primary w-full" onClick={() => setDrawer(false)}>
                Voir {results.length} création{results.length > 1 ? "s" : ""}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Select({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: Option[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Toutes</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
