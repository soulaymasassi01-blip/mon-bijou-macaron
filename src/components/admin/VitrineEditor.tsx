"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, ImagePlus, Loader2, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { resetVitrineSection, saveVitrine, type VitrineState } from "@/app/admin/vitrine-actions";
import { MediaModal } from "@/components/admin/ResourceForm";
import { btnDanger, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";
import { SITE_IMAGES } from "@/lib/vitrine-images";
import { DEFAULT_VITRINE, type Vitrine, type VitrineSection } from "@/lib/vitrine";

type Product = Vitrine["products"][number];
type Category = Vitrine["categories"][number];
type Flavor = Vitrine["flavors"][number];
type Size = Vitrine["sizes"][number];
type Shop = Vitrine["shops"][number];

const TABS: { key: VitrineSection; label: string; hint: string }[] = [
  { key: "texts", label: "Textes et photos", hint: "Titre, bannière d'accueil, Noël, événements, la maison, mentions de bas de page." },
  { key: "products", label: "Produits", hint: "La vitrine : nom, catégorie, prix, description, photo, mise en avant." },
  { key: "categories", label: "Catégories", hint: "Les filtres affichés au-dessus des produits (l'onglet « Tout » est automatique)." },
  { key: "flavors", label: "Parfums", hint: "Les parfums proposés dans « Composez votre coffret »." },
  { key: "sizes", label: "Coffret à composer", hint: "Les tailles de coffret et leur prix." },
  { key: "shops", label: "Boutiques", hint: "Adresses, horaires (pour le badge « Ouvert maintenant ») et itinéraires." },
  { key: "contact", label: "Contact", hint: "Téléphone, Instagram, Facebook et Glovo." },
];

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "element";

export function VitrineEditor({ initial, updatedAt }: { initial: Vitrine; updatedAt: string | null }) {
  const [tab, setTab] = useState<VitrineSection>("texts");
  const [data, setData] = useState<Vitrine>(initial);
  const [saved, setSaved] = useState<Vitrine>(initial);
  const [state, setState] = useState<VitrineState | null>(null);
  const [pending, start] = useTransition();
  const dirty = (k: VitrineSection) => JSON.stringify(data[k]) !== JSON.stringify(saved[k]);
  const anyDirty = TABS.some((t) => dirty(t.key));

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (anyDirty) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyDirty]);

  const set = <K extends VitrineSection>(k: K, v: Vitrine[K]) => setData((d) => ({ ...d, [k]: v }));

  const save = () => start(async () => {
    const res = await saveVitrine(tab, data[tab]);
    setState(res);
    if (res.ok) setSaved((s) => ({ ...s, [tab]: data[tab] }));
  });
  const reset = () => {
    if (!confirm(`Rétablir le contenu d'origine de « ${TABS.find((t) => t.key === tab)?.label} » ? Vos modifications de cette rubrique seront remplacées.`)) return;
    start(async () => {
      const res = await resetVitrineSection(tab);
      setState(res);
      if (res.ok) {
        const original = structuredClone(DEFAULT_VITRINE[tab]);
        setData((d) => ({ ...d, [tab]: original }));
        setSaved((s) => ({ ...s, [tab]: original }));
      }
    });
  };

  const current = TABS.find((t) => t.key === tab)!;
  const categoryOptions = data.categories;

  return (
    <div>
      <div role="tablist" aria-label="Rubriques du site" className="mb-5 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => { setTab(t.key); setState(null); }}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
              tab === t.key ? "border-cocoa font-medium" : "border-transparent text-cocoa-soft hover:text-cocoa",
            )}
          >
            {t.label}
            {dirty(t.key) ? <span className="ml-1.5 inline-block size-1.5 rounded-full bg-rose align-middle" aria-label="modifié" /> : null}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-cocoa-soft">{current.hint}</p>
        <div className="flex flex-wrap gap-2">
          <a href="/" target="_blank" rel="noreferrer" className={btnSecondary}><ExternalLink className="size-4" /> Voir le site</a>
          <button type="button" className={btnSecondary} onClick={reset} disabled={pending}><RotateCcw className="size-4" /> Contenu d&apos;origine</button>
          <button type="button" className={btnPrimary} onClick={save} disabled={pending || !dirty(tab)}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} Enregistrer
          </button>
        </div>
      </div>

      {state ? (
        <div role={state.ok ? "status" : "alert"} className={cn("mb-5 rounded-sm border px-4 py-3 text-sm", state.ok ? "border-pistachio-deep/30 bg-pistachio/30" : "border-[#a2343f]/30 bg-[#a2343f]/5 text-[#7d2430]")}>
          <p>{state.message}</p>
          {state.errors?.length ? <ul className="mt-1 list-disc pl-5">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
        </div>
      ) : null}

      {tab === "texts" ? <TextsTab v={data.texts} onChange={(v) => set("texts", v)} categories={categoryOptions} /> : null}
      {tab === "products" ? <ProductsTab list={data.products} onChange={(v) => set("products", v)} categories={categoryOptions} /> : null}
      {tab === "categories" ? <CategoriesTab list={data.categories} products={data.products} onChange={(v) => set("categories", v)} /> : null}
      {tab === "flavors" ? <FlavorsTab list={data.flavors} onChange={(v) => set("flavors", v)} /> : null}
      {tab === "sizes" ? <SizesTab list={data.sizes} onChange={(v) => set("sizes", v)} /> : null}
      {tab === "shops" ? <ShopsTab list={data.shops} onChange={(v) => set("shops", v)} /> : null}
      {tab === "contact" ? <ContactTab v={data.contact} onChange={(v) => set("contact", v)} /> : null}

      <p className="mt-8 text-xs text-cocoa-soft">
        Chaque rubrique s&apos;enregistre séparément ; le site est mis à jour dans la minute.
        {updatedAt ? ` Dernière modification : ${new Date(updatedAt).toLocaleString("fr-FR")}.` : " Le site affiche pour l'instant le contenu d'origine de la maquette."}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Champs */

function Field({ label, children, hint, className }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className={labelCls}>{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-cocoa-soft">{hint}</span> : null}
    </label>
  );
}
function Text({ label, value, onChange, max, hint, className, type = "text" }: { label: string; value: string; onChange: (v: string) => void; max?: number; hint?: string; className?: string; type?: string }) {
  return <Field label={label} hint={hint} className={className}><input type={type} className={inputCls} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} /></Field>;
}
function Area({ label, value, onChange, max, rows = 3, hint }: { label: string; value: string; onChange: (v: string) => void; max?: number; rows?: number; hint?: string }) {
  return <Field label={label} hint={hint}><textarea className={inputCls} rows={rows} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} /></Field>;
}
function Num({ label, value, onChange, step = 1, min = 0, max, suffix, className }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; suffix?: string; className?: string }) {
  return (
    <Field label={label} className={className}>
      <span className="flex items-center gap-2">
        <input type="number" inputMode="decimal" className={inputCls} value={Number.isFinite(value) ? value : ""} step={step} min={min} max={max} onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))} />
        {suffix ? <span className="text-sm text-cocoa-soft">{suffix}</span> : null}
      </span>
    </Field>
  );
}
function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-0.5 size-4 accent-cocoa" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}{hint ? <span className="block text-xs text-cocoa-soft">{hint}</span> : null}</span>
    </label>
  );
}
function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <span className="flex items-center gap-2">
        <input type="color" className="h-10 w-12 shrink-0 cursor-pointer rounded-sm border border-line bg-white" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
        <input className={inputCls} value={value} maxLength={7} onChange={(e) => onChange(e.target.value)} />
      </span>
    </Field>
  );
}
function Select({ label, value, onChange, options, className }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string }) {
  return (
    <Field label={label} className={className}>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

/** Choix d'une photo : photos du site (/img) ou médiathèque. */
function ImageField({ label, value, onChange, allowEmpty = true, compact = false }: { label: string; value: string; onChange: (v: string) => void; allowEmpty?: boolean; compact?: boolean }) {
  const [open, setOpen] = useState<null | "site" | "media">(null);
  return (
    <div>
      {compact ? null : <span className={labelCls}>{label}</span>}
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setOpen("site")} className={cn("relative shrink-0 overflow-hidden rounded-sm border border-line bg-white", compact ? "size-14" : "size-20")} aria-label={`${label} : changer la photo`}>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="size-full object-cover" />
          ) : <ImagePlus className="m-auto size-6 text-cocoa-soft" strokeWidth={1.3} />}
        </button>
        {compact ? null : (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnSecondary} onClick={() => setOpen("site")}>Photos du site</button>
            <button type="button" className={btnSecondary} onClick={() => setOpen("media")}>Médiathèque</button>
            {allowEmpty && value ? <button type="button" className={btnSecondary} onClick={() => onChange("")}>Retirer</button> : null}
          </div>
        )}
      </div>
      {open === "site" ? <SitePhotos value={value} onClose={() => setOpen(null)} onMedia={() => setOpen("media")} onPick={(u) => { onChange(u); setOpen(null); }} onClear={allowEmpty ? () => { onChange(""); setOpen(null); } : undefined} /> : null}
      {open === "media" ? (
        <MediaModal accept="image" onClose={() => setOpen(null)} onPick={(m) => { const u = mediaUrl(m); if (u) onChange(u); setOpen(null); }} />
      ) : null}
    </div>
  );
}

function SitePhotos({ value, onPick, onClose, onMedia, onClear }: { value: string; onPick: (u: string) => void; onClose: () => void; onMedia: () => void; onClear?: () => void }) {
  const [q, setQ] = useState("");
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const list = SITE_IMAGES.filter((u) => u.includes(q.toLowerCase()));
  return (
    <div role="dialog" aria-modal="true" aria-label="Photos du site" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-cocoa/40 p-2 md:p-8">
      <div className="w-full max-w-5xl rounded-sm bg-[#F7F3EE] p-4 shadow-2xl md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-3xl">Photos du site</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnSecondary} onClick={onMedia}>Ouvrir la médiathèque (importer)</button>
            {onClear ? <button type="button" className={btnSecondary} onClick={onClear}>Sans photo</button> : null}
            <button type="button" className={btnSecondary} onClick={onClose} aria-label="Fermer"><X className="size-4" /></button>
          </div>
        </div>
        <label className="relative mb-4 block max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cocoa-soft" />
          <input className={cn(inputCls, "pl-9")} placeholder="Rechercher (ex. noel, pistache)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher une photo" />
        </label>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {list.map((u) => (
            <li key={u}>
              <button type="button" onClick={() => onPick(u)} className={cn("block w-full overflow-hidden rounded-sm border-2 bg-white", u === value ? "border-cocoa" : "border-transparent hover:border-line")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                <span className="block truncate px-1 py-0.5 text-[0.65rem] text-cocoa-soft">{u.replace("/img/", "")}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- Listes */

function move<T>(list: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}
function RowTools({ i, n, onMove, onDelete, label }: { i: number; n: number; onMove: (d: -1 | 1) => void; onDelete: () => void; label: string }) {
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" className={cn(btnSecondary, "min-h-9 px-2")} onClick={() => onMove(-1)} disabled={i === 0} aria-label={`Monter ${label}`}><ArrowUp className="size-4" /></button>
      <button type="button" className={cn(btnSecondary, "min-h-9 px-2")} onClick={() => onMove(1)} disabled={i === n - 1} aria-label={`Descendre ${label}`}><ArrowDown className="size-4" /></button>
      <button type="button" className={cn(btnDanger, "min-h-9 px-2")} onClick={() => { if (confirm(`Supprimer « ${label} » ?`)) onDelete(); }} aria-label={`Supprimer ${label}`}><Trash2 className="size-4" /></button>
    </div>
  );
}
const card = "rounded-sm border border-line bg-ivory p-4";

/* -------------------------------------------------------------- Onglets */

function TextsTab({ v, onChange, categories }: { v: Vitrine["texts"]; onChange: (v: Vitrine["texts"]) => void; categories: Category[] }) {
  const f = <K extends keyof Vitrine["texts"]>(k: K) => (x: Vitrine["texts"][K]) => onChange({ ...v, [k]: x });
  return (
    <div className="space-y-6">
      <section className={card}>
        <h2 className="mb-4 font-display text-2xl">En-tête et référencement</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Text label="Titre de la page (onglet du navigateur)" value={v.page_title} onChange={f("page_title")} max={80} />
          <ImageField label="Logo" value={v.logo} onChange={f("logo")} allowEmpty={false} />
          <div className="md:col-span-2"><Area label="Description pour Google" value={v.meta_description} onChange={f("meta_description")} max={300} rows={2} /></div>
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-4 font-display text-2xl">Bannière d&apos;accueil</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <Text label="Titre" value={v.hero_title} onChange={f("hero_title")} max={120} />
            <Area label="Texte" value={v.hero_text} onChange={f("hero_text")} max={400} />
            <Text label="Mention sous les produits (prix)" value={v.price_note} onChange={f("price_note")} max={200} hint="Laissez vide pour masquer. À retirer quand les prix sont confirmés." />
          </div>
          <div className="space-y-4">
            <ImageField label="Photo" value={v.hero_image} onChange={f("hero_image")} allowEmpty={false} />
            <Text label="Description de la photo (accessibilité)" value={v.hero_alt} onChange={f("hero_alt")} max={200} />
            <ImageField label="Photo de l'onglet « Tout »" value={v.all_image} onChange={f("all_image")} />
            <ImageField label="Photo du coffret composé (panier)" value={v.box_image} onChange={f("box_image")} />
          </div>
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-4 font-display text-2xl">Encart saisonnier (Noël)</h2>
        <div className="mb-4"><Toggle label="Afficher l'encart sur le site" checked={v.noel_visible} onChange={f("noel_visible")} /></div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <Text label="Titre" value={v.noel_title} onChange={f("noel_title")} max={120} />
            <Area label="Texte" value={v.noel_text} onChange={f("noel_text")} max={400} />
            <Text label="Texte du bouton" value={v.noel_button} onChange={f("noel_button")} max={60} />
            <Select label="Le bouton affiche la catégorie" value={v.noel_category} onChange={f("noel_category")} options={[{ value: "", label: "Tout" }, ...categories.map((c) => ({ value: c.key, label: c.name }))]} />
          </div>
          <div className="space-y-4">
            <ImageField label="Photo" value={v.noel_image} onChange={f("noel_image")} />
            <Text label="Description de la photo" value={v.noel_alt} onChange={f("noel_alt")} max={200} />
          </div>
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-4 font-display text-2xl">Événements</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <Text label="Titre" value={v.events_title} onChange={f("events_title")} max={120} />
            <Area label="Texte" value={v.events_text} onChange={f("events_text")} max={500} />
          </div>
          <div className="space-y-4">
            <ImageField label="Photo" value={v.events_image} onChange={f("events_image")} />
            <Text label="Description de la photo" value={v.events_alt} onChange={f("events_alt")} max={200} />
          </div>
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-4 font-display text-2xl">La maison</h2>
        <div className="space-y-4">
          <Text label="Titre" value={v.maison_title} onChange={f("maison_title")} max={160} />
          <Area label="Premier paragraphe" value={v.maison_text1} onChange={f("maison_text1")} max={500} />
          <Area label="Second paragraphe" value={v.maison_text2} onChange={f("maison_text2")} max={500} />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <ImageField label="Photo 1" value={v.maison_image1} onChange={f("maison_image1")} />
              <Text label="Légende" value={v.maison_caption1} onChange={f("maison_caption1")} max={120} />
              <Text label="Description de la photo" value={v.maison_alt1} onChange={f("maison_alt1")} max={200} />
            </div>
            <div className="space-y-3">
              <ImageField label="Photo 2" value={v.maison_image2} onChange={f("maison_image2")} />
              <Text label="Légende" value={v.maison_caption2} onChange={f("maison_caption2")} max={120} />
              <Text label="Description de la photo" value={v.maison_alt2} onChange={f("maison_alt2")} max={200} />
            </div>
          </div>
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-4 font-display text-2xl">Mentions</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Text label="Sous un produit à retirer" value={v.pickup_note} onChange={f("pickup_note")} max={200} />
          <Text label="Sous un produit sur commande" value={v.on_order_note} onChange={f("on_order_note")} max={200} />
          <div className="md:col-span-2">
            <Area label="Allergènes (bas de page)" value={v.allergen_note} onChange={f("allergen_note")} max={600} hint="Information à faire valider par la maison avant toute modification." />
          </div>
        </div>
      </section>
    </div>
  );
}

function ProductsTab({ list, onChange, categories }: { list: Product[]; onChange: (v: Product[]) => void; categories: Category[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const catName = useMemo(() => Object.fromEntries(categories.map((c) => [c.key, c.name])), [categories]);
  const shown = list.map((p, i) => ({ p, i })).filter(({ p }) => (!cat || p.category === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase())));
  const update = (i: number, patch: Partial<Product>) => onChange(list.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const add = () => {
    const base = slugify("nouveau-produit");
    let id = base, n = 2;
    while (list.some((p) => p.id === id)) id = `${base}-${n++}`;
    const p: Product = { id, name: "Nouveau produit", category: cat || categories[0]?.key || "", price: 0, description: "", image: "", featured: 0, on_order: false, visible: false };
    onChange([p, ...list]);
    setOpen(id);
    setQ("");
  };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="relative block w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cocoa-soft" />
          <input className={cn(inputCls, "pl-9")} placeholder="Rechercher un produit" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un produit" />
        </label>
        <select className={cn(inputCls, "w-full sm:w-72")} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrer par catégorie">
          <option value="">Toutes les catégories ({list.length})</option>
          {categories.map((c) => <option key={c.key} value={c.key}>{c.name} ({list.filter((p) => p.category === c.key).length})</option>)}
        </select>
        <button type="button" className={btnPrimary} onClick={add}><Plus className="size-4" /> Ajouter un produit</button>
      </div>
      <p className="mb-3 text-xs text-cocoa-soft">Les produits « masqués » restent ici mais n&apos;apparaissent pas sur le site. Un nouveau produit est masqué tant que vous ne l&apos;affichez pas.</p>
      <ul className="space-y-2">
        {shown.map(({ p, i }) => {
          const expanded = open === p.id;
          return (
            <li key={`${p.id}-${i}`} className={cn(card, "p-3", !p.visible && "opacity-70")}>
              <div className="flex flex-wrap items-center gap-3">
                <ImageField label={p.name} value={p.image} onChange={(image) => update(i, { image })} compact />
                <div className="min-w-0 flex-1">
                  <input className={cn(inputCls, "font-medium")} value={p.name} maxLength={120} onChange={(e) => update(i, { name: e.target.value })} aria-label="Nom du produit" />
                  <p className="mt-1 text-xs text-cocoa-soft">
                    {catName[p.category] ?? <span className="text-[#7d2430]">catégorie inconnue</span>}
                    {p.featured ? ` · mis en avant n° ${p.featured}` : ""}
                    {p.on_order ? " · sur commande" : ""}
                    {p.visible ? "" : " · masqué"}
                  </p>
                </div>
                <label className="flex items-center gap-1 text-sm">
                  <input type="number" inputMode="decimal" className={cn(inputCls, "w-24")} value={p.price} min={0} step={0.5} onChange={(e) => update(i, { price: e.target.value === "" ? 0 : Number(e.target.value) })} aria-label={`Prix de ${p.name}`} />
                  DT
                </label>
                <Toggle label="Visible" checked={p.visible} onChange={(visible) => update(i, { visible })} />
                <button type="button" className={cn(btnSecondary, "min-h-9 px-2")} onClick={() => setOpen(expanded ? null : p.id)} aria-expanded={expanded} aria-label={`Détails de ${p.name}`}>
                  <ChevronDown className={cn("size-4 transition-transform", expanded && "rotate-180")} />
                </button>
                <RowTools i={i} n={list.length} label={p.name} onMove={(d) => onChange(move(list, i, d))} onDelete={() => onChange(list.filter((_, j) => j !== i))} />
              </div>
              {expanded ? (
                <div className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-2">
                  <div className="space-y-4">
                    <Area label="Description" value={p.description} onChange={(description) => update(i, { description })} max={300} />
                    <Select label="Catégorie" value={p.category} onChange={(category) => update(i, { category })} options={[...categories.map((c) => ({ value: c.key, label: c.name })), ...(catName[p.category] ? [] : [{ value: p.category, label: `${p.category} (inconnue)` }])]} />
                    <Toggle label="Sur commande" checked={p.on_order} onChange={(on_order) => update(i, { on_order })} hint="Affiche la mention « Sur commande » au lieu de « À retirer »." />
                  </div>
                  <div className="space-y-4">
                    <ImageField label="Photo" value={p.image} onChange={(image) => update(i, { image })} />
                    <Num label="Mise en avant (ordre dans « Tout »)" value={p.featured} onChange={(featured) => update(i, { featured: Math.max(0, Math.round(featured)) })} max={999} />
                    <Text label="Identifiant (sert au panier, sans accents ni espaces)" value={p.id} onChange={(id) => update(i, { id: slugify(id) })} max={60} />
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {shown.length === 0 ? <p className="py-8 text-center text-sm text-cocoa-soft">Aucun produit ne correspond.</p> : null}
    </div>
  );
}

function CategoriesTab({ list, products, onChange }: { list: Category[]; products: Product[]; onChange: (v: Category[]) => void }) {
  const update = (i: number, patch: Partial<Category>) => onChange(list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div>
      <button type="button" className={cn(btnPrimary, "mb-4")} onClick={() => {
        let key = "nouvelle", n = 2;
        while (list.some((c) => c.key === key)) key = `nouvelle-${n++}`;
        onChange([...list, { key, name: "Nouvelle catégorie", image: "" }]);
      }}><Plus className="size-4" /> Ajouter une catégorie</button>
      <ul className="space-y-2">
        {list.map((c, i) => {
          const count = products.filter((p) => p.category === c.key).length;
          return (
            <li key={i} className={cn(card, "flex flex-wrap items-end gap-3 p-3")}>
              <ImageField label={c.name} value={c.image} onChange={(image) => update(i, { image })} compact />
              <Text className="min-w-40 flex-1" label="Nom affiché" value={c.name} onChange={(name) => update(i, { name })} max={40} />
              <Text className="w-48" label="Identifiant" value={c.key} onChange={(key) => update(i, { key: slugify(key) })} max={60} hint={`${count} produit${count > 1 ? "s" : ""}`} />
              <RowTools i={i} n={list.length} label={c.name} onMove={(d) => onChange(move(list, i, d))} onDelete={() => {
                if (count && !confirm(`${count} produit(s) utilisent encore cette catégorie et ne seront plus filtrables. Continuer ?`)) return;
                onChange(list.filter((_, j) => j !== i));
              }} />
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-cocoa-soft">Changer l&apos;identifiant d&apos;une catégorie détache ses produits : modifiez plutôt le nom affiché.</p>
    </div>
  );
}

function FlavorsTab({ list, onChange }: { list: Flavor[]; onChange: (v: Flavor[]) => void }) {
  const update = (i: number, patch: Partial<Flavor>) => onChange(list.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  return (
    <div>
      <button type="button" className={cn(btnPrimary, "mb-4")} onClick={() => onChange([...list, { name: "Nouveau parfum", shell: "#f6ebcf", filling: "#fff8e4", image: "" }])}>
        <Plus className="size-4" /> Ajouter un parfum
      </button>
      <ul className="space-y-2">
        {list.map((f, i) => (
          <li key={i} className={cn(card, "flex flex-wrap items-end gap-3 p-3")}>
            <span className="mb-1 flex size-12 shrink-0 flex-col overflow-hidden rounded-full border border-line" aria-hidden>
              <span className="flex-1" style={{ background: f.shell }} /><span className="h-2" style={{ background: f.filling }} /><span className="flex-1" style={{ background: f.shell }} />
            </span>
            <Text className="min-w-40 flex-1" label="Nom" value={f.name} onChange={(name) => update(i, { name })} max={40} />
            <Color label="Coque" value={f.shell} onChange={(shell) => update(i, { shell })} />
            <Color label="Garniture" value={f.filling} onChange={(filling) => update(i, { filling })} />
            <ImageField label={f.name} value={f.image} onChange={(image) => update(i, { image })} compact />
            <RowTools i={i} n={list.length} label={f.name} onMove={(d) => onChange(move(list, i, d))} onDelete={() => onChange(list.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-cocoa-soft">Sans photo, le parfum est dessiné avec ses deux couleurs. Changer l&apos;ordre ou supprimer un parfum vide les coffrets en cours de composition des visiteurs.</p>
    </div>
  );
}

function SizesTab({ list, onChange }: { list: Size[]; onChange: (v: Size[]) => void }) {
  const update = (i: number, patch: Partial<Size>) => onChange(list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <div>
      <button type="button" className={cn(btnPrimary, "mb-4")} onClick={() => onChange([...list, { count: 36, price: 0 }])} disabled={list.length >= 6}>
        <Plus className="size-4" /> Ajouter une taille
      </button>
      <ul className="space-y-2">
        {list.map((s, i) => (
          <li key={i} className={cn(card, "flex flex-wrap items-end gap-3 p-3")}>
            <Num className="w-40" label="Nombre de macarons" value={s.count} onChange={(count) => update(i, { count: Math.round(count) })} min={1} max={60} />
            <Num className="w-40" label="Prix" value={s.price} onChange={(price) => update(i, { price })} step={0.5} suffix="DT" />
            <RowTools i={i} n={list.length} label={`Coffret de ${s.count}`} onMove={(d) => onChange(move(list, i, d))} onDelete={() => onChange(list.filter((_, j) => j !== i))} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-cocoa-soft">Le coffret par défaut est le deuxième de la liste quand il existe.</p>
    </div>
  );
}

function ShopsTab({ list, onChange }: { list: Shop[]; onChange: (v: Shop[]) => void }) {
  const update = (i: number, patch: Partial<Shop>) => onChange(list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <div>
      <button type="button" className={cn(btnPrimary, "mb-4")} onClick={() => onChange([...list, { name: "Nouvelle boutique", kind: "", hours_label: "", open_hour: 10, close_hour: 20, map_url: "", image: "", image_alt: "" }])} disabled={list.length >= 10}>
        <Plus className="size-4" /> Ajouter une boutique
      </button>
      <ul className="space-y-3">
        {list.map((s, i) => (
          <li key={i} className={card}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="font-display text-xl">{s.name || "Boutique"}</h3>
              <RowTools i={i} n={list.length} label={s.name} onMove={(d) => onChange(move(list, i, d))} onDelete={() => onChange(list.filter((_, j) => j !== i))} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4">
                <Text label="Nom" value={s.name} onChange={(name) => update(i, { name })} max={60} />
                <Text label="Type (ex. La boutique, Le stand)" value={s.kind} onChange={(kind) => update(i, { kind })} max={80} />
                <Text label="Horaires affichés" value={s.hours_label} onChange={(hours_label) => update(i, { hours_label })} max={80} />
                <div className="flex gap-3">
                  <Num className="w-36" label="Ouverture" value={s.open_hour} onChange={(open_hour) => update(i, { open_hour: Math.round(open_hour) })} max={23} suffix="h" />
                  <Num className="w-36" label="Fermeture" value={s.close_hour} onChange={(close_hour) => update(i, { close_hour: Math.round(close_hour) })} min={1} max={24} suffix="h" />
                </div>
                <Text label="Lien de l'itinéraire (Google Maps)" type="url" value={s.map_url} onChange={(map_url) => update(i, { map_url })} max={500} />
              </div>
              <div className="space-y-4">
                <ImageField label="Photo" value={s.image} onChange={(image) => update(i, { image })} />
                <Text label="Description de la photo" value={s.image_alt} onChange={(image_alt) => update(i, { image_alt })} max={200} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-cocoa-soft">Les heures d&apos;ouverture et de fermeture servent au badge « Ouvert maintenant ». Le nom de chaque boutique est proposé comme lieu de retrait dans le panier.</p>
    </div>
  );
}

function ContactTab({ v, onChange }: { v: Vitrine["contact"]; onChange: (v: Vitrine["contact"]) => void }) {
  const f = <K extends keyof Vitrine["contact"]>(k: K) => (x: Vitrine["contact"][K]) => onChange({ ...v, [k]: x });
  return (
    <div className={cn(card, "grid gap-4 md:grid-cols-2")}>
      <Text label="Téléphone" type="tel" value={v.phone} onChange={f("phone")} max={25} hint="Utilisé dans le panier et les demandes d'événement." />
      <Text label="Texte sous le téléphone" value={v.phone_label} onChange={f("phone_label")} max={120} />
      <Text label="Compte Instagram (sans @)" value={v.instagram} onChange={(x) => f("instagram")(x.replace(/^@/, ""))} max={30} />
      <Text label="Texte sous Instagram" value={v.instagram_label} onChange={f("instagram_label")} max={120} />
      <Text label="Page Facebook (lien https://)" type="url" value={v.facebook_url} onChange={f("facebook_url")} max={300} hint="Laissez vide pour masquer." />
      <span className="hidden md:block" />
      <Text label="Lien Glovo (https://)" type="url" value={v.glovo_url} onChange={f("glovo_url")} max={300} hint="Laissez vide pour masquer." />
      <Text label="Texte sous Glovo" value={v.glovo_label} onChange={f("glovo_label")} max={120} />
    </div>
  );
}
