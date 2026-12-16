"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Check, Film, Loader2, Search, Trash2, UploadCloud, X } from "lucide-react";
import { deleteMedia, listMedia, registerMedia, updateMedia } from "@/app/admin/media-actions";
import { prepareImage, uploadToStorage, type CropPreset } from "@/components/admin/upload";
import { btnDanger, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/admin/ui";
import { mediaUrl } from "@/lib/media";
import type { Media } from "@/lib/types";

export const FOLDERS: { value: string; label: string }[] = [
  { value: "logo", label: "Logo" },
  { value: "identite", label: "Identité visuelle" },
  { value: "macarons", label: "Macarons" },
  { value: "coffrets", label: "Coffrets" },
  { value: "collections", label: "Collections" },
  { value: "evenements", label: "Événements" },
  { value: "boutiques", label: "Boutiques" },
  { value: "bannieres", label: "Bannières" },
  { value: "videos", label: "Vidéos" },
  { value: "instagram", label: "Instagram" },
  { value: "divers", label: "Divers" },
];
const RIGHTS = [
  { value: "autorise", label: "Utilisation autorisée" },
  { value: "a_verifier", label: "Droits à vérifier (non affiché sur le site)" },
  { value: "refuse", label: "Utilisation refusée" },
];
const SOURCES = [
  { value: "proprietaire", label: "Fourni par la maison" },
  { value: "instagram", label: "Publication Instagram de la marque" },
  { value: "photographe", label: "Photographe" },
  { value: "autre", label: "Autre" },
];

type Pending = { id: string; file: File; preview: string; alt: string; status: "idle" | "uploading" | "done" | "error"; error?: string };

export function MediaBrowser({
  mode = "library",
  onPick,
  defaultFolder,
  accept = "all",
}: {
  mode?: "library" | "picker";
  onPick?: (m: Media) => void;
  defaultFolder?: string;
  accept?: "all" | "image" | "video";
}) {
  const [items, setItems] = useState<Media[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState(mode === "picker" ? "" : "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Media | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const load = useCallback(
    async (p = 0) => {
      setLoading(true);
      setError("");
      try {
        const res = await listMedia({ q, folder, kind: accept === "all" ? undefined : accept, page: p });
        setItems((cur) => (p === 0 ? res.items : [...cur, ...res.items]));
        setTotal(res.total);
        setPage(p);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [q, folder, accept],
  );

  useEffect(() => {
    const t = setTimeout(() => load(0), 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="relative min-w-48 flex-1">
            <label htmlFor="media-q" className="sr-only">Rechercher</label>
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-cocoa-soft" aria-hidden />
            <input id="media-q" className={`${inputCls} pl-9`} placeholder="Rechercher (texte alternatif, titre, crédit…)" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div>
            <label htmlFor="media-folder" className="sr-only">Dossier</label>
            <select id="media-folder" className={inputCls} value={folder} onChange={(e) => setFolder(e.target.value)}>
              <option value="">Tous les dossiers</option>
              {FOLDERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
          <button type="button" className={btnPrimary} onClick={() => setShowUpload((v) => !v)}>
            <UploadCloud className="size-4" /> Importer
          </button>
        </div>

        {showUpload ? (
          <Uploader
            defaultFolder={defaultFolder ?? (folder || "divers")}
            accept={accept}
            onDone={(created) => {
              setItems((cur) => [...created, ...cur]);
              setTotal((t) => t + created.length);
              if (created.length === 1) setSelected(created[0]);
              setShowUpload(false);
            }}
          />
        ) : null}

        {error ? <p role="alert" className="mb-4 text-sm text-[#7d2430]">{error}</p> : null}
        <p className="mb-3 text-xs text-cocoa-soft">{total} fichier{total > 1 ? "s" : ""}</p>
        {items.length ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
            {items.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setSelected(m)}
                  onDoubleClick={() => mode === "picker" && onPick?.(m)}
                  className={`group relative block aspect-square w-full overflow-hidden rounded-sm border bg-white ${selected?.id === m.id ? "border-cocoa ring-2 ring-cocoa" : "border-line"}`}
                  aria-label={m.alt_text || m.path}
                >
                  <Thumb m={m} />
                  {m.rights_status !== "autorise" ? (
                    <span className="absolute bottom-1 left-1 rounded-sm bg-champagne px-1 text-[0.6rem] text-cocoa">{m.rights_status === "refuse" ? "Refusé" : "Droits ?"}</span>
                  ) : null}
                  {!m.alt_text ? <span className="absolute right-1 top-1 rounded-sm bg-rose-deep px-1 text-[0.6rem] text-ivory">Alt manquant</span> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : !loading ? (
          <p className="rounded-sm border border-dashed border-line p-10 text-center text-sm text-cocoa-soft">Aucun média. Importez vos premières photographies.</p>
        ) : null}
        {loading ? <p className="mt-4 flex items-center gap-2 text-sm text-cocoa-soft"><Loader2 className="size-4 animate-spin" /> Chargement…</p> : null}
        {items.length < total && !loading ? (
          <button type="button" className={`${btnSecondary} mt-4`} onClick={() => load(page + 1)}>Charger plus</button>
        ) : null}
      </div>

      <aside className="lg:sticky lg:top-4 lg:self-start">
        {selected ? (
          <MediaDetails
            key={selected.id}
            media={selected}
            mode={mode}
            onPick={onPick}
            onChange={(m) => {
              setItems((cur) => cur.map((x) => (x.id === m.id ? m : x)));
              setSelected(m);
            }}
            onDelete={(id) => {
              setItems((cur) => cur.filter((x) => x.id !== id));
              setTotal((t) => t - 1);
              setSelected(null);
            }}
          />
        ) : (
          <div className="rounded-sm border border-dashed border-line p-6 text-sm text-cocoa-soft">
            Sélectionnez un média pour modifier son texte alternatif, son dossier, sa source et ses droits.
          </div>
        )}
      </aside>
    </div>
  );
}

function Thumb({ m }: { m: Media }) {
  const url = mediaUrl(m);
  if (m.kind === "video") {
    return (
      <span className="flex size-full items-center justify-center bg-cocoa/5 text-cocoa-soft">
        <Film className="size-6" />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" loading="lazy" className="size-full object-cover" /> : null;
}

function MediaDetails({ media, mode, onPick, onChange, onDelete }: { media: Media; mode: string; onPick?: (m: Media) => void; onChange: (m: Media) => void; onDelete: (id: string) => void }) {
  const [draft, setDraft] = useState({
    alt_text: media.alt_text,
    title: media.title ?? "",
    folder: media.folder,
    source_type: media.source_type,
    source_url: media.source_url ?? "",
    credit: media.credit ?? "",
    rights_status: media.rights_status as string,
    tags: media.tags.join(", "),
  });
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const url = mediaUrl(media);
  const set = (k: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  return (
    <div className="space-y-4 rounded-sm border border-line bg-ivory p-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-white">
        {media.kind === "video" ? (
          <video src={url ?? undefined} controls className="size-full object-contain" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url ?? ""} alt="" className="size-full object-contain" />
        )}
      </div>
      <p className="break-all text-xs text-cocoa-soft">
        {media.width && media.height ? `${media.width} × ${media.height} px · ` : ""}
        {media.size_bytes ? `${Math.round(media.size_bytes / 1024)} Ko · ` : ""}
        {media.mime_type}
      </p>
      {mode === "picker" && onPick ? (
        <button type="button" className={`${btnPrimary} w-full`} onClick={() => onPick(media)}>
          <Check className="size-4" /> Utiliser ce média
        </button>
      ) : null}
      <div>
        <label className={labelCls} htmlFor="m-alt">Texte alternatif (accessibilité, SEO)</label>
        <textarea id="m-alt" className={inputCls} rows={2} value={draft.alt_text} onChange={set("alt_text")} placeholder="Ex. : Coffret de 12 macarons pastel, ruban doré" />
      </div>
      <div>
        <label className={labelCls} htmlFor="m-title">Titre</label>
        <input id="m-title" className={inputCls} value={draft.title} onChange={set("title")} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls} htmlFor="m-folder">Dossier</label>
          <select id="m-folder" className={inputCls} value={draft.folder} onChange={set("folder")}>
            {FOLDERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="m-source">Source</label>
          <select id="m-source" className={inputCls} value={draft.source_type} onChange={set("source_type")}>
            {SOURCES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className={labelCls} htmlFor="m-rights">Droits</label>
        <select id="m-rights" className={inputCls} value={draft.rights_status} onChange={set("rights_status")}>
          {RIGHTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
        <p className="mt-1 text-xs text-cocoa-soft">Seuls les médias « autorisés » s&apos;affichent sur le site public.</p>
      </div>
      <div>
        <label className={labelCls} htmlFor="m-url">Lien de la source (ex. publication Instagram)</label>
        <input id="m-url" className={inputCls} value={draft.source_url} onChange={set("source_url")} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls} htmlFor="m-credit">Crédit</label>
          <input id="m-credit" className={inputCls} value={draft.credit} onChange={set("credit")} />
        </div>
        <div>
          <label className={labelCls} htmlFor="m-tags">Mots-clés</label>
          <input id="m-tags" className={inputCls} value={draft.tags} onChange={set("tags")} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btnPrimary}
          disabled={pending}
          onClick={() =>
            start(async () => {
              try {
                await updateMedia(media.id, draft);
                onChange({ ...media, ...draft, title: draft.title || null, source_url: draft.source_url || null, credit: draft.credit || null, rights_status: draft.rights_status as Media["rights_status"], tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean) });
                setMsg("Enregistré.");
              } catch (e) {
                setMsg((e as Error).message);
              }
            })
          }
        >
          Enregistrer
        </button>
        {url ? <button type="button" className={btnSecondary} onClick={() => navigator.clipboard.writeText(url).then(() => setMsg("Lien copié."))}>Copier le lien</button> : null}
        <button
          type="button"
          className={btnDanger}
          disabled={pending}
          onClick={() => {
            if (!confirm("Supprimer définitivement ce média ? Il disparaîtra des pages qui l'utilisent.")) return;
            start(async () => {
              try {
                await deleteMedia(media.id);
                onDelete(media.id);
              } catch (e) {
                setMsg((e as Error).message);
              }
            });
          }}
        >
          <Trash2 className="size-4" /> Supprimer
        </button>
      </div>
      {msg ? <p role="status" className="text-sm text-cocoa-soft">{msg}</p> : null}
    </div>
  );
}

function Uploader({ defaultFolder, accept, onDone }: { defaultFolder: string; accept: string; onDone: (created: Media[]) => void }) {
  const [files, setFiles] = useState<Pending[]>([]);
  const [folder, setFolder] = useState(defaultFolder);
  const [rights, setRights] = useState("autorise");
  const [source, setSource] = useState("proprietaire");
  const [sourceUrl, setSourceUrl] = useState("");
  const [credit, setCredit] = useState("");
  const [crop, setCrop] = useState<CropPreset>("original");
  const [focusX, setFocusX] = useState(50);
  const [focusY, setFocusY] = useState(50);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const acceptAttr = accept === "image" ? "image/*" : accept === "video" ? "video/mp4,video/webm" : "image/*,video/mp4,video/webm";

  const add = (list: FileList | null) => {
    if (!list) return;
    const next = [...list]
      .filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"))
      .slice(0, 40)
      .map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file), alt: "", status: "idle" as const }));
    setFiles((cur) => [...cur, ...next]);
  };

  const run = async () => {
    setBusy(true);
    const created: Media[] = [];
    for (const p of files) {
      if (p.status === "done") continue;
      setFiles((cur) => cur.map((x) => (x.id === p.id ? { ...x, status: "uploading" } : x)));
      try {
        if (p.file.size > 50 * 1024 * 1024) throw new Error("Fichier trop lourd (50 Mo max.)");
        const prepared = await prepareImage(p.file, { crop, focusX: focusX / 100, focusY: focusY / 100 });
        const path = await uploadToStorage(prepared.blob, prepared.type, folder, p.file.name);
        const media = await registerMedia({
          path, mime_type: prepared.type, width: prepared.width, height: prepared.height, size_bytes: prepared.blob.size,
          folder, alt_text: p.alt, source_type: source, source_url: sourceUrl, credit, rights_status: rights,
        });
        created.push(media);
        setFiles((cur) => cur.map((x) => (x.id === p.id ? { ...x, status: "done" } : x)));
      } catch (e) {
        setFiles((cur) => cur.map((x) => (x.id === p.id ? { ...x, status: "error", error: (e as Error).message } : x)));
      }
    }
    setBusy(false);
    if (created.length) onDone(created);
  };

  return (
    <div className="mb-6 space-y-4 rounded-sm border border-line bg-ivory p-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
        className={`flex flex-col items-center justify-center rounded-sm border-2 border-dashed p-8 text-center ${drag ? "border-cocoa bg-white" : "border-line"}`}
      >
        <UploadCloud className="size-8 text-cocoa-soft" strokeWidth={1.3} />
        <p className="mt-2 text-sm">Glissez-déposez vos photos et vidéos ici</p>
        <button type="button" className={`${btnSecondary} mt-3`} onClick={() => inputRef.current?.click()}>Choisir des fichiers</button>
        <input ref={inputRef} type="file" multiple accept={acceptAttr} className="sr-only" onChange={(e) => add(e.target.files)} />
        <p className="mt-2 text-xs text-cocoa-soft">Les images sont automatiquement redimensionnées (2400 px) et converties en WebP.</p>
      </div>

      {files.length ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Sel id="u-folder" label="Dossier" value={folder} onChange={setFolder} options={FOLDERS} />
            <Sel id="u-rights" label="Droits" value={rights} onChange={setRights} options={RIGHTS} />
            <Sel id="u-source" label="Source" value={source} onChange={setSource} options={SOURCES} />
            <div><label className={labelCls} htmlFor="u-url">Lien de la source</label><input id="u-url" className={inputCls} value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} /></div>
            <div><label className={labelCls} htmlFor="u-credit">Crédit</label><input id="u-credit" className={inputCls} value={credit} onChange={(e) => setCredit(e.target.value)} /></div>
            <Sel id="u-crop" label="Recadrage" value={crop} onChange={(v) => setCrop(v as CropPreset)} options={[
              { value: "original", label: "Aucun (format d'origine)" }, { value: "1:1", label: "Carré 1:1" }, { value: "4:5", label: "Portrait 4:5 (fiches produits)" },
              { value: "3:2", label: "Paysage 3:2" }, { value: "16:9", label: "Bannière 16:9" },
            ]} />
          </div>
          {crop !== "original" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelCls} htmlFor="u-fx">Point focal horizontal : {focusX} %</label><input id="u-fx" type="range" min={0} max={100} value={focusX} onChange={(e) => setFocusX(Number(e.target.value))} className="w-full" /></div>
              <div><label className={labelCls} htmlFor="u-fy">Point focal vertical : {focusY} %</label><input id="u-fy" type="range" min={0} max={100} value={focusY} onChange={(e) => setFocusY(Number(e.target.value))} className="w-full" /></div>
            </div>
          ) : null}
          <ul className="space-y-2">
            {files.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-sm border border-line bg-white p-2">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-sm bg-cream">
                  {p.file.type.startsWith("video/") ? <Film className="m-auto mt-5 size-6 text-cocoa-soft" /> : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.preview}
                      alt=""
                      className="size-full object-cover"
                      style={crop !== "original" ? { objectPosition: `${focusX}% ${focusY}%`, aspectRatio: crop.replace(":", "/") } : undefined}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-cocoa-soft">{p.file.name} · {Math.round(p.file.size / 1024)} Ko</p>
                  <label className="sr-only" htmlFor={`alt-${p.id}`}>Texte alternatif</label>
                  <input id={`alt-${p.id}`} className={`${inputCls} mt-1 !py-1.5 text-sm`} placeholder="Texte alternatif (description de l'image)" value={p.alt} onChange={(e) => setFiles((cur) => cur.map((x) => (x.id === p.id ? { ...x, alt: e.target.value } : x)))} />
                  {p.error ? <p className="mt-1 text-xs text-[#7d2430]">{p.error}</p> : null}
                </div>
                <span className="w-20 text-right text-xs">
                  {p.status === "uploading" ? <Loader2 className="ml-auto size-4 animate-spin" /> : p.status === "done" ? "Importé" : p.status === "error" ? "Erreur" : (
                    <button type="button" aria-label="Retirer" onClick={() => setFiles((cur) => cur.filter((x) => x.id !== p.id))}><X className="ml-auto size-4" /></button>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className={btnPrimary} disabled={busy} onClick={run}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
            Importer {files.filter((f) => f.status !== "done").length} fichier(s)
          </button>
        </>
      ) : null}
    </div>
  );
}

function Sel({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div>
      <label className={labelCls} htmlFor={id}>{label}</label>
      <select id={id} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
