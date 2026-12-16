"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bulkProducts } from "@/app/admin/actions";
import { btnSecondary, inputCls } from "@/components/admin/ui";

export function ProductBulkTable({ rows, headers, isAdmin }: { rows: { id: string; cells: React.ReactNode[] }[]; headers: string[]; isAdmin: boolean }) {
  const [sel, setSel] = useState<string[]>([]);
  const [op, setOp] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  void isAdmin;
  const all = rows.length > 0 && sel.length === rows.length;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
        <span className="text-cocoa-soft">{sel.length} sélectionné(s)</span>
        <label htmlFor="bulk-op" className="sr-only">Action groupée</label>
        <select id="bulk-op" className={`${inputCls} w-auto`} value={op} onChange={(e) => setOp(e.target.value)} disabled={!sel.length}>
          <option value="">Action groupée…</option>
          <option value="verify">Marquer « Vérifié »</option>
          <option value="publish">Publier</option>
          <option value="draft">Repasser en brouillon</option>
          <option value="archive">Archiver</option>
          <option value="feature">Mettre en avant</option>
          <option value="unfeature">Retirer de la mise en avant</option>
          <option value="available">Disponible</option>
          <option value="unavailable">Indisponible</option>
        </select>
        <button
          type="button"
          className={btnSecondary}
          disabled={!sel.length || !op || pending}
          onClick={() =>
            start(async () => {
              const res = await bulkProducts(sel, op);
              setMsg(res.message ?? "");
              if (res.ok) {
                setSel([]);
                router.refresh();
              }
            })
          }
        >
          Appliquer
        </button>
        {msg ? <span className="text-cocoa-soft">{msg}</span> : null}
      </div>
      <div className="overflow-x-auto rounded-sm border border-line bg-ivory">
        <table className="w-full min-w-[48rem] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-cocoa-soft">
            <tr>
              <th scope="col" className="w-10 px-4 py-3">
                <input type="checkbox" aria-label="Tout sélectionner" checked={all} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} className="size-4 accent-[var(--color-cocoa)]" />
              </th>
              {headers.map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} className={sel.includes(r.id) ? "bg-white" : "hover:bg-white"}>
                <td className="px-4 py-3">
                  <input type="checkbox" aria-label="Sélectionner" checked={sel.includes(r.id)} onChange={(e) => setSel((cur) => (e.target.checked ? [...cur, r.id] : cur.filter((x) => x !== r.id)))} className="size-4 accent-[var(--color-cocoa)]" />
                </td>
                {r.cells.map((c, i) => (
                  <td key={i} className="px-4 py-3">
                    {i === 0 ? <Link href={`/admin/produits/${r.id}`} className="font-medium underline-offset-4 hover:underline">{c}</Link> : c}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={headers.length + 1} className="px-4 py-10 text-center text-cocoa-soft">Aucun produit.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
