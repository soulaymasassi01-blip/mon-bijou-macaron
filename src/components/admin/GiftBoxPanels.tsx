"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveGiftBoxOptions, setGiftBoxFlavors } from "@/app/admin/actions";
import { Links } from "@/components/admin/ProductPanels";
import { btnPrimary, btnSecondary, inputCls } from "@/components/admin/ui";
import { millimesToInput, parsePriceToMillimes } from "@/lib/format";
import type { GiftBoxOption } from "@/lib/types";

const KINDS = [
  { value: "format", label: "Format" }, { value: "ruban", label: "Ruban" }, { value: "emballage", label: "Emballage" },
  { value: "carte", label: "Carte" }, { value: "personnalisation", label: "Personnalisation" }, { value: "autre", label: "Autre" },
];

export function GiftBoxPanels({ boxId, selectedFlavors, flavorOptions, options }: { boxId: string; selectedFlavors: string[]; flavorOptions: { value: string; label: string; color?: string | null }[]; options: GiftBoxOption[] }) {
  const [rows, setRows] = useState(options.map((o) => ({ name: o.name, kind: o.kind, price: millimesToInput(o.price_millimes), is_available: o.is_available })));
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <Links kind="flavors" title="Saveurs autorisées dans ce coffret" initial={selectedFlavors} options={flavorOptions} onSave={(ids) => setGiftBoxFlavors(boxId, ids)} />
      <section className="rounded-sm border border-line bg-ivory p-5">
        <h2 className="font-display text-2xl">Options de personnalisation</h2>
        <p className="mt-1 text-xs text-cocoa-soft">Ruban, carte, emballage… Laissez le prix vide si l&apos;option est offerte ou à confirmer.</p>
        <ul className="mt-4 space-y-2">
          {rows.map((r, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto] gap-2 rounded-sm border border-line bg-white p-2">
              <input aria-label="Nom de l'option" className={inputCls} value={r.name} placeholder="Nom" onChange={(e) => setRows((c) => c.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <button type="button" className={btnSecondary} aria-label="Supprimer l'option" onClick={() => setRows((c) => c.filter((_, j) => j !== i))}><Trash2 className="size-4" /></button>
              <div className="col-span-2 grid grid-cols-3 gap-2">
                <select aria-label="Type" className={inputCls} value={r.kind} onChange={(e) => setRows((c) => c.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}>
                  {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
                <input aria-label="Prix" className={inputCls} placeholder="Prix DT" value={r.price} onChange={(e) => setRows((c) => c.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.is_available} onChange={(e) => setRows((c) => c.map((x, j) => (j === i ? { ...x, is_available: e.target.checked } : x)))} className="size-4 accent-[var(--color-cocoa)]" /> Active</label>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className={btnSecondary} onClick={() => setRows((c) => [...c, { name: "", kind: "ruban", price: "", is_available: true }])}><Plus className="size-4" /> Option</button>
          <button type="button" className={btnPrimary} disabled={pending} onClick={() => start(async () => {
            const r = await saveGiftBoxOptions(boxId, rows.map((x) => ({ name: x.name, kind: x.kind, price_millimes: parsePriceToMillimes(x.price), is_available: x.is_available })));
            setMsg(r.message ?? "");
          })}>Enregistrer les options</button>
          {msg ? <span className="text-sm text-cocoa-soft" role="status">{msg}</span> : null}
        </div>
      </section>
    </>
  );
}
