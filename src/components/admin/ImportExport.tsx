"use client";

import { useState, useTransition } from "react";
import { FileUp } from "lucide-react";
import { parseCsv } from "@/lib/csv";
import { importProducts, updatePrices, type ImportResult } from "@/app/admin/import-actions";
import { btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/admin/ui";

type Kind = "produits" | "prix";

async function readRows(file: File): Promise<Record<string, unknown>[]> {
  const text = await file.text();
  if (file.name.toLowerCase().endsWith(".json")) {
    const data = JSON.parse(text);
    if (!Array.isArray(data)) throw new Error("Le JSON doit être une liste d'objets.");
    return data;
  }
  return parseCsv(text).rows;
}

export function ImportExport() {
  const [kind, setKind] = useState<Kind>("produits");
  const [mode, setMode] = useState<"create_update" | "create_only">("create_update");
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  const run = (apply: boolean) =>
    start(async () => {
      if (!rows) return;
      setErr("");
      const r = kind === "produits" ? await importProducts(rows, mode, apply) : await updatePrices(rows, apply);
      setResult(r);
    });

  const errorReport = () => {
    if (!result?.errors?.length) return;
    const lines = ["ligne;slug;erreurs", ...result.errors.map((e) => `${e.line};${e.slug};"${e.messages.join(" | ").replace(/"/g, '""')}"`)];
    const url = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "rapport-erreurs-import.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="imp-kind" className={labelCls}>Type d&apos;import</label>
          <select id="imp-kind" className={inputCls} value={kind} onChange={(e) => { setKind(e.target.value as Kind); setResult(null); }}>
            <option value="produits">Produits (création / mise à jour)</option>
            <option value="prix">Mise à jour groupée des prix</option>
          </select>
        </div>
        {kind === "produits" ? (
          <div>
            <label htmlFor="imp-mode" className={labelCls}>Produits existants (même slug)</label>
            <select id="imp-mode" className={inputCls} value={mode} onChange={(e) => { setMode(e.target.value as typeof mode); setResult(null); }}>
              <option value="create_update">Mettre à jour</option>
              <option value="create_only">Ignorer (création seule)</option>
            </select>
          </div>
        ) : null}
        <div>
          <label htmlFor="imp-file" className={labelCls}>Fichier CSV ou JSON</label>
          <label className={`${btnSecondary} w-full cursor-pointer`}>
            <FileUp className="size-4" aria-hidden />{fileName || "Choisir un fichier"}
            <input id="imp-file" type="file" accept=".csv,.json,text/csv,application/json" className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                setResult(null); setErr(""); setRows(null);
                if (!f) return;
                if (f.size > 5_000_000) { setErr("Fichier trop volumineux (5 Mo maximum)."); return; }
                try { setFileName(f.name); setRows(await readRows(f)); } catch (x) { setErr((x as Error).message || "Fichier illisible."); }
              }} />
          </label>
        </div>
      </div>
      <p className="text-xs text-cocoa-soft">
        {kind === "produits"
          ? "Colonnes : slug, name, category_slug, product_type, lifecycle, availability, verification, price_dt, piece_count, weight_grams, format, colors (séparées par |), short_description, description, is_new, source_url, internal_notes. Les produits importés restent en brouillon ; un prix n'est retenu que si verification = verifie."
          : "Colonnes : slug ; price_dt (ex. 58,000 — vide pour retirer le prix) ; variant (facultatif, nom exact de la variante). Seuls les produits vérifiés peuvent recevoir un prix."}
      </p>
      {err ? <p role="alert" className="text-sm text-[#7d2430]">{err}</p> : null}
      {rows ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm">{rows.length} ligne(s) lue(s).</span>
          <button type="button" className={btnSecondary} disabled={pending} onClick={() => run(false)}>{pending ? "Analyse…" : "Prévisualiser"}</button>
          {result && !result.applied && result.ok ? (
            <button type="button" className={btnPrimary} disabled={pending} onClick={() => run(true)}>Confirmer l&apos;import</button>
          ) : null}
        </div>
      ) : null}
      {result ? (
        <div className="space-y-4" aria-live="polite">
          {result.message ? <p className={`text-sm font-medium ${result.ok ? "text-pistachio-deep" : "text-[#7d2430]"}`}>{result.message}</p> : null}
          {result.errors?.length ? (
            <div className="rounded-sm border border-[#a2343f]/30 bg-[#a2343f]/5 p-4">
              <div className="mb-2 flex items-center justify-between gap-2"><p className="text-sm font-medium">{result.errors.length} erreur(s)</p><button type="button" className="text-sm underline" onClick={errorReport}>Télécharger le rapport</button></div>
              <ul className="max-h-60 space-y-1 overflow-auto text-sm">{result.errors.map((e, i) => <li key={i}>Ligne {e.line} {e.slug ? `(${e.slug})` : ""} : {e.messages.join(" ; ")}</li>)}</ul>
            </div>
          ) : null}
          {result.preview?.length ? (
            <div className="max-h-96 overflow-auto rounded-sm border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-ivory text-left text-xs uppercase tracking-[0.12em] text-cocoa-soft"><tr><th className="px-3 py-2">Ligne</th><th className="px-3 py-2">Élément</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">Détail</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {result.preview.map((p) => (
                    <tr key={p.line + p.slug}>
                      <td className="px-3 py-1.5 text-cocoa-soft">{p.line}</td>
                      <td className="px-3 py-1.5">{p.slug}</td>
                      <td className="px-3 py-1.5">{p.action === "create" ? "Création (brouillon)" : p.action === "update" ? "Mise à jour" : "Ignoré"}</td>
                      <td className="px-3 py-1.5 text-cocoa-soft">{p.before !== undefined ? `${p.before} → ${p.after}` : null}{p.warnings.join(" ; ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
