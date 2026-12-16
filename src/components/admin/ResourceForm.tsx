"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { Copy, ExternalLink, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { deleteResource, duplicateProduct, saveResource, type ActionState } from "@/app/admin/actions";
import { MediaBrowser } from "@/components/admin/MediaBrowser";
import { btnDanger, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/admin/ui";
import type { Field, Resource } from "@/lib/admin/resources";
import { millimesToInput, slugify } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { Media } from "@/lib/types";

type Options = Record<string, { value: string; label: string }[]>;

/** Les fonctions (publicPath) ne traversent pas la frontière serveur/client : on passe l'URL calculée. */
export function ResourceForm({
  resource,
  record,
  relationOptions,
  media,
  isAdmin,
  publicUrl,
}: {
  resource: Omit<Resource, "publicPath">;
  record: Record<string, unknown> | null;
  relationOptions: Options;
  media: Record<string, Media>;
  isAdmin: boolean;
  publicUrl?: string | null;
}) {
  const id = (record?.id as string) ?? null;
  const [state, action] = useActionState<ActionState, FormData>(saveResource.bind(null, resource.key, id), { ok: false });
  const [values, setValues] = useState<Record<string, unknown>>(record ?? defaultsFor(resource));
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [pending, start] = useTransition();
  const [dirtyAt, setDirtyAt] = useState<unknown>(null);
  // « modifié » = changement saisi depuis le dernier enregistrement réussi
  const dirty = dirtyAt !== null && (dirtyAt === state || !state.ok);
  const setDirty = (v: boolean) => setDirtyAt(v ? state : null);
  const errors = state.errors ?? {};

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const set = (name: string, v: unknown) => {
    setDirty(true);
    setValues((cur) => {
      const next = { ...cur, [name]: v };
      for (const f of resource.groups.flatMap((g) => g.fields)) {
        if (f.type === "slug" && f.slugFrom === name && !slugTouched) next[f.name] = slugify(String(v ?? ""));
      }
      return next;
    });
  };

  return (
    <form action={action} className="space-y-6" noValidate onChange={() => setDirty(true)}>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className={`rounded-sm border px-4 py-3 text-sm ${state.ok ? "border-pistachio-deep/30 bg-pistachio/20" : "border-[#a2343f]/30 bg-[#a2343f]/5 text-[#7d2430]"}`}>
          {state.message}
        </p>
      ) : null}

      {resource.groups.map((g) => (
        <fieldset key={g.title} className="rounded-sm border border-line bg-ivory p-5 md:p-6">
          <legend className="px-1 font-display text-2xl">{g.title}</legend>
          <div className="mt-2 grid gap-5 md:grid-cols-2">
            {g.fields.filter((f) => !f.adminOnly || isAdmin).map((f) => (
              <div key={f.name} className={f.wide || f.type === "hours" || f.type === "json" ? "md:col-span-2" : ""}>
                <FieldInput
                  field={f}
                  value={values[f.name]}
                  onChange={(v) => {
                    if (f.type === "slug") setSlugTouched(true);
                    set(f.name, v);
                  }}
                  error={errors[f.name]}
                  options={f.relation ? (relationOptions[f.relation] ?? []).filter((o) => o.value !== id) : f.options ?? []}
                  media={media}
                  readOnly={Boolean(id && f.readOnlyOnEdit)}
                />
              </div>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-t border-line bg-[#F7F3EE]/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <SaveButton />
        {dirty ? <span className="text-xs text-cocoa-soft">Modifications non enregistrées</span> : null}
        <span className="flex-1" />
        {id && publicUrl ? (
          <Link href={resource.key === "produits" ? `/admin/apercu/produits/${id}` : publicUrl} target="_blank" className={btnSecondary}>
            <ExternalLink className="size-4" /> {resource.key === "produits" ? "Prévisualiser" : "Voir sur le site"}
          </Link>
        ) : null}
        {id && resource.key === "produits" ? (
          <button type="button" className={btnSecondary} disabled={pending} onClick={() => start(async () => { await duplicateProduct(id); })}>
            <Copy className="size-4" /> Dupliquer
          </button>
        ) : null}
        {id && resource.deletable && (resource.deletable === "staff" || isAdmin) ? (
          <button
            type="button"
            className={btnDanger}
            disabled={pending}
            onClick={() => {
              if (!confirm(`Supprimer définitivement « ${String(values[resource.titleField] ?? "")} » ? Cette action est irréversible.${resource.key === "produits" ? "\n\nAstuce : vous pouvez plutôt passer le statut à « Archivé »." : ""}`)) return;
              start(async () => {
                const res = await deleteResource(resource.key, id);
                if (res && !res.ok) alert(res.message);
              });
            }}
          >
            <Trash2 className="size-4" /> Supprimer
          </button>
        ) : null}
      </div>
    </form>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return <button type="submit" className={btnPrimary} disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>;
}

function defaultsFor(resource: Omit<Resource, "publicPath">): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  for (const f of resource.groups.flatMap((g) => g.fields)) {
    if (f.type === "boolean") d[f.name] = ["show_in_menu", "is_visible", "is_available", "is_seasonal"].includes(f.name);
    else if (f.type === "select" && f.required) d[f.name] = f.options?.[0]?.value;
    else if (f.type === "number" && f.required) d[f.name] = f.name === "min_flavors" ? 1 : f.name === "message_max_length" ? 200 : f.min ?? 0;
    else if (f.name === "sort_order") d[f.name] = 0;
  }
  if ("verification" in d) d.verification = "a_valider";
  if ("status" in d) d.status = "draft";
  if ("availability" in d) d.availability = "disponible";
  if ("rights_status" in d) d.rights_status = "a_verifier";
  if (resource.key === "occasions") d.is_active = false;
  if (resource.key === "annonces") d.is_active = true;
  return d;
}

function toLocalInput(iso: unknown) {
  if (!iso) return "";
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return "";
  // Heure de Tunis (UTC+1)
  return new Date(d.getTime() + 60 * 60 * 1000).toISOString().slice(0, 16);
}

function FieldInput({
  field: f,
  value,
  onChange,
  error,
  options,
  media,
  readOnly,
}: {
  field: Field;
  value: unknown;
  onChange: (v: unknown) => void;
  error?: string;
  options: { value: string; label: string }[];
  media: Record<string, Media>;
  readOnly?: boolean;
}) {
  const id = `fld-${f.name}`;
  const describedBy = [f.help ? `${id}-help` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const common = { id, name: f.name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, className: inputCls, readOnly };
  const label = (
    <label htmlFor={id} className={labelCls}>
      {f.label}
      {f.required ? <span className="text-rose-deep"> *</span> : null}
    </label>
  );
  const footer = (
    <>
      {f.help ? <p id={`${id}-help`} className="mt-1 text-xs text-cocoa-soft">{f.help}</p> : null}
      {error ? <p id={`${id}-err`} className="mt-1 text-sm text-[#7d2430]">{error}</p> : null}
    </>
  );

  switch (f.type) {
    case "boolean":
      return (
        <div>
          <label className="flex min-h-10 items-center gap-3 text-sm">
            <input type="checkbox" name={f.name} checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[var(--color-cocoa)]" aria-describedby={describedBy} />
            {f.label}
          </label>
          {footer}
        </div>
      );
    case "textarea":
      return <div>{label}<textarea {...common} rows={f.name === "description" || f.name === "body" ? 6 : 3} maxLength={f.maxLength} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{f.maxLength ? <p className="mt-1 text-right text-xs text-cocoa-soft">{String(value ?? "").length} / {f.maxLength}</p> : null}{footer}</div>;
    case "select":
    case "relation":
      return (
        <div>
          {label}
          <select {...common} value={String(value ?? "")} onChange={(e) => onChange(e.target.value || null)} disabled={readOnly}>
            {!f.required ? <option value="">— Aucune —</option> : null}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {footer}
        </div>
      );
    case "price":
      return <div>{label}<div className="relative"><input {...common} inputMode="decimal" value={typeof value === "number" ? millimesToInput(value) : String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder="Nous contacter" /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-cocoa-soft">DT</span></div>{footer}</div>;
    case "number":
      return <div>{label}<input {...common} type="number" step={["latitude", "longitude"].includes(f.name) ? "any" : 1} min={f.min} max={f.max} value={value === null || value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value)} />{footer}</div>;
    case "color":
      return (
        <div>
          {label}
          <div className="flex gap-2">
            <input type="color" aria-label={`${f.label} (sélecteur)`} value={String(value || "#E9C4C4")} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-10 w-14 cursor-pointer rounded-sm border border-line bg-white" />
            <input {...common} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder="#E9C4C4" />
          </div>
          {footer}
        </div>
      );
    case "datetime":
      return <div>{label}<input {...common} type="datetime-local" value={typeof value === "string" && value.length > 16 ? toLocalInput(value) : String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{footer}</div>;
    case "date":
      return <div>{label}<input {...common} type="date" value={String(value ?? "").slice(0, 10)} onChange={(e) => onChange(e.target.value)} />{footer}</div>;
    case "tags":
      return <div>{label}<input {...common} value={Array.isArray(value) ? value.join(", ") : String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{footer}</div>;
    case "json":
      return <div>{label}<textarea {...common} rows={4} className={`${inputCls} font-mono text-xs`} value={typeof value === "string" ? value : JSON.stringify(value ?? {}, null, 2)} onChange={(e) => onChange(e.target.value)} />{footer}</div>;
    case "hours":
      return <div>{label}<HoursInput name={f.name} value={value} onChange={onChange} />{footer}</div>;
    case "media":
      return <div>{label}<MediaField name={f.name} value={value ? String(value) : ""} onChange={onChange} initial={value ? media[String(value)] : undefined} folder={f.mediaFolder} accept={f.name === "video_media_id" ? "video" : f.name === "media_id" || f.name.endsWith("media_id") ? "all" : "image"} />{footer}</div>;
    default:
      return <div>{label}<input {...common} type={f.type === "url" ? "url" : "text"} maxLength={f.maxLength} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{footer}</div>;
  }
}

function HoursInput({ name, value, onChange }: { name: string; value: unknown; onChange: (v: unknown) => void }) {
  const rows = (Array.isArray(value) ? value : []) as { days: string; hours: string }[];
  const update = (next: { days: string; hours: string }[]) => onChange(next);
  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <input aria-label="Jours" className={inputCls} placeholder="Lundi – Samedi" value={r.days} onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, days: e.target.value } : x)))} />
          <input aria-label="Horaires" className={inputCls} placeholder="10h – 20h" value={r.hours} onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, hours: e.target.value } : x)))} />
          <button type="button" className={btnSecondary} aria-label="Retirer cette ligne" onClick={() => update(rows.filter((_, j) => j !== i))}><X className="size-4" /></button>
        </div>
      ))}
      <button type="button" className={btnSecondary} onClick={() => update([...rows, { days: "", hours: "" }])}><Plus className="size-4" /> Ajouter une ligne</button>
    </div>
  );
}

export function MediaField({
  name,
  value,
  onChange,
  initial,
  folder,
  accept = "all",
}: {
  name: string;
  value: string;
  onChange: (v: string | null) => void;
  initial?: Media;
  folder?: string;
  accept?: "all" | "image" | "video";
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Media | undefined>(initial);
  const url = current ? mediaUrl(current) : null;
  return (
    <div>
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center gap-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-sm border border-line bg-white">
          {current && url ? (
            current.kind === "video" ? <video src={url} className="size-full object-cover" muted /> : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt="" className="size-full object-cover" />
            )
          ) : <ImagePlus className="m-auto mt-7 size-6 text-cocoa-soft" strokeWidth={1.3} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnSecondary} onClick={() => setOpen(true)}>{value ? "Remplacer" : "Choisir ou importer"}</button>
          {value ? <button type="button" className={btnSecondary} onClick={() => { setCurrent(undefined); onChange(null); }}>Retirer</button> : null}
        </div>
      </div>
      {current && current.rights_status !== "autorise" ? <p className="mt-1 text-xs text-champagne-deep">Droits non confirmés : ce média ne s&apos;affichera pas sur le site.</p> : null}
      {open ? (
        <MediaModal
          onClose={() => setOpen(false)}
          onPick={(m) => { setCurrent(m); onChange(m.id); setOpen(false); }}
          folder={folder}
          accept={accept}
        />
      ) : null}
    </div>
  );
}

export function MediaModal({ onClose, onPick, folder, accept }: { onClose: () => void; onPick: (m: Media) => void; folder?: string; accept?: "all" | "image" | "video" }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Médiathèque" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-cocoa/40 p-2 md:p-8">
      <div className="w-full max-w-6xl rounded-sm bg-[#F7F3EE] p-4 shadow-2xl md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-3xl">Médiathèque</h2>
          <button type="button" className={btnSecondary} onClick={onClose} aria-label="Fermer"><X className="size-4" /></button>
        </div>
        <MediaBrowser mode="picker" onPick={onPick} defaultFolder={folder} accept={accept} />
      </div>
    </div>
  );
}
