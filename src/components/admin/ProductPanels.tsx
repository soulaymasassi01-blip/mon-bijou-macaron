"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Star, Trash2, X } from "lucide-react";
import { saveVariants, setProductImages, setProductLinks } from "@/app/admin/actions";
import { MediaModal } from "@/components/admin/ResourceForm";
import { btnPrimary, btnSecondary, inputCls } from "@/components/admin/ui";
import { millimesToInput, parsePriceToMillimes } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { Media, ProductVariant } from "@/lib/types";

type Opt = { value: string; label: string; color?: string | null };

function Panel({ title, children, description }: { title: string; children: React.ReactNode; description?: string }) {
  return (
    <section className="rounded-sm border border-line bg-ivory p-5">
      <h2 className="font-display text-2xl">{title}</h2>
      {description ? <p className="mt-1 text-xs text-cocoa-soft">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function useSaver() {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) =>
    start(async () => {
      const r = await fn();
      setMsg(r.message ?? (r.ok ? "Enregistré." : "Erreur."));
    });
  return { msg, pending, run };
}

export function ProductPanels({
  productId,
  images,
  variants,
  selected,
  options,
}: {
  productId: string;
  images: { media: Media; is_cover: boolean }[];
  variants: ProductVariant[];
  selected: { flavors: string[]; collections: string[]; occasions: string[] };
  options: { flavors: Opt[]; collections: Opt[]; occasions: Opt[] };
}) {
  return (
    <>
      <Gallery productId={productId} initial={images} />
      <Variants productId={productId} initial={variants} />
      <Links productId={productId} kind="flavors" title="Saveurs" initial={selected.flavors} options={options.flavors} />
      <Links productId={productId} kind="collections" title="Collections" initial={selected.collections} options={options.collections} />
      <Links productId={productId} kind="occasions" title="Occasions" initial={selected.occasions} options={options.occasions} />
    </>
  );
}

function Gallery({ productId, initial }: { productId: string; initial: { media: Media; is_cover: boolean }[] }) {
  const [items, setItems] = useState(initial.map((i) => i.media));
  const [cover, setCover] = useState(initial.find((i) => i.is_cover)?.media.id ?? initial[0]?.media.id ?? null);
  const [open, setOpen] = useState(false);
  const { msg, pending, run } = useSaver();
  const move = (i: number, d: number) => setItems((cur) => {
    const next = [...cur];
    const j = i + d;
    if (j < 0 || j >= next.length) return cur;
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  return (
    <Panel title="Photographies" description="La photo marquée d'une étoile est la couverture. Seuls les médias aux droits « autorisés » s'affichent sur le site.">
      <ul className="grid grid-cols-3 gap-2">
        {items.map((m, i) => (
          <li key={m.id} className="group relative aspect-square overflow-hidden rounded-sm border border-line bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(m) ?? ""} alt={m.alt_text} className="size-full object-cover" />
            {m.rights_status !== "autorise" ? <span className="absolute left-1 top-1 rounded-sm bg-champagne px-1 text-[0.6rem]">Droits ?</span> : null}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-cocoa/70 p-1 text-ivory opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
              <button type="button" aria-label="Définir comme couverture" onClick={() => setCover(m.id)}><Star className={`size-4 ${cover === m.id ? "fill-champagne text-champagne" : ""}`} /></button>
              <button type="button" aria-label="Monter" onClick={() => move(i, -1)}><ArrowUp className="size-4" /></button>
              <button type="button" aria-label="Descendre" onClick={() => move(i, 1)}><ArrowDown className="size-4" /></button>
              <button type="button" aria-label="Retirer de la galerie" onClick={() => setItems((cur) => cur.filter((x) => x.id !== m.id))}><X className="size-4" /></button>
            </div>
            {cover === m.id ? <Star className="absolute right-1 top-1 size-4 fill-champagne text-champagne" aria-label="Couverture" /> : null}
          </li>
        ))}
        <li>
          <button type="button" onClick={() => setOpen(true)} className="flex aspect-square w-full flex-col items-center justify-center rounded-sm border border-dashed border-line text-xs text-cocoa-soft hover:border-cocoa">
            <ImagePlus className="size-6" strokeWidth={1.3} /> Ajouter
          </button>
        </li>
      </ul>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className={btnPrimary} disabled={pending} onClick={() => run(() => setProductImages(productId, items.map((m) => m.id), cover))}>Enregistrer la galerie</button>
        {msg ? <span className="text-sm text-cocoa-soft" role="status">{msg}</span> : null}
      </div>
      {open ? (
        <MediaModal
          folder="macarons"
          accept="image"
          onClose={() => setOpen(false)}
          onPick={(m) => {
            setItems((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));
            if (!cover) setCover(m.id);
            setOpen(false);
          }}
        />
      ) : null}
    </Panel>
  );
}

type VRow = { name: string; sku: string; price: string; piece_count: string; weight_grams: string; is_available: boolean };

function Variants({ productId, initial }: { productId: string; initial: ProductVariant[] }) {
  const [rows, setRows] = useState<VRow[]>(initial.map((v) => ({
    name: v.name, sku: v.sku ?? "", price: millimesToInput(v.price_millimes), piece_count: v.piece_count ? String(v.piece_count) : "",
    weight_grams: v.weight_grams ? String(v.weight_grams) : "", is_available: v.is_available,
  })));
  const { msg, pending, run } = useSaver();
  const upd = (i: number, k: keyof VRow, v: string | boolean) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <Panel title="Variantes" description="Formats proposés (ex. : 6, 12, 24 pièces). Le prix d'une variante remplace le prix du produit.">
      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={i} className="space-y-2 rounded-sm border border-line bg-white p-3">
            <div className="flex gap-2">
              <input aria-label="Nom de la variante" className={inputCls} placeholder="Nom (ex. : 12 pièces)" value={r.name} onChange={(e) => upd(i, "name", e.target.value)} />
              <button type="button" className={btnSecondary} aria-label="Supprimer la variante" onClick={() => setRows((cur) => cur.filter((_, j) => j !== i))}><Trash2 className="size-4" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input aria-label="Prix (DT)" className={inputCls} placeholder="Prix DT" inputMode="decimal" value={r.price} onChange={(e) => upd(i, "price", e.target.value)} />
              <input aria-label="Pièces" className={inputCls} placeholder="Pièces" inputMode="numeric" value={r.piece_count} onChange={(e) => upd(i, "piece_count", e.target.value)} />
              <input aria-label="Grammes" className={inputCls} placeholder="g" inputMode="numeric" value={r.weight_grams} onChange={(e) => upd(i, "weight_grams", e.target.value)} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <input aria-label="Référence" className={`${inputCls} max-w-40`} placeholder="Référence (SKU)" value={r.sku} onChange={(e) => upd(i, "sku", e.target.value)} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.is_available} onChange={(e) => upd(i, "is_available", e.target.checked)} className="size-4 accent-[var(--color-cocoa)]" /> Disponible</label>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className={btnSecondary} onClick={() => setRows((cur) => [...cur, { name: "", sku: "", price: "", piece_count: "", weight_grams: "", is_available: true }])}><Plus className="size-4" /> Variante</button>
        <button
          type="button"
          className={btnPrimary}
          disabled={pending}
          onClick={() => {
            const bad = rows.find((r) => r.price && Number.isNaN(parsePriceToMillimes(r.price)));
            if (bad) return alert(`Prix invalide pour « ${bad.name} » (ex. : 43,000)`);
            run(() => saveVariants(productId, rows.map((r) => ({
              name: r.name, sku: r.sku || null, price_millimes: parsePriceToMillimes(r.price),
              piece_count: r.piece_count ? Number(r.piece_count) : null, weight_grams: r.weight_grams ? Number(r.weight_grams) : null, is_available: r.is_available,
            }))));
          }}
        >
          Enregistrer les variantes
        </button>
        {msg ? <span className="text-sm text-cocoa-soft" role="status">{msg}</span> : null}
      </div>
    </Panel>
  );
}

export function Links({ productId, kind, title, initial, options, onSave }: { productId?: string; kind: "flavors" | "collections" | "occasions"; title: string; initial: string[]; options: Opt[]; onSave?: (ids: string[]) => Promise<{ ok: boolean; message?: string }> }) {
  const [sel, setSel] = useState<string[]>(initial);
  const { msg, pending, run } = useSaver();
  return (
    <Panel title={title}>
      {options.length ? (
        <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
          {options.map((o) => (
            <li key={o.value}>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-[var(--color-cocoa)]" checked={sel.includes(o.value)} onChange={(e) => setSel((cur) => (e.target.checked ? [...cur, o.value] : cur.filter((x) => x !== o.value)))} />
                {o.color ? <span className="size-3 rounded-full border border-cocoa/10" style={{ background: o.color }} /> : null}
                {o.label}
              </label>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-cocoa-soft">Aucun élément. Créez-en depuis le menu correspondant.</p>}
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className={btnPrimary} disabled={pending} onClick={() => run(() => (onSave ? onSave(sel) : setProductLinks(productId!, kind, sel)))}>Enregistrer</button>
        {msg ? <span className="text-sm text-cocoa-soft" role="status">{msg}</span> : null}
      </div>
    </Panel>
  );
}
