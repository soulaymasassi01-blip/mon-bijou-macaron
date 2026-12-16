import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, PageHeader, btnPrimary, btnSecondary, inputCls } from "@/components/admin/ui";
import { ProductBulkTable } from "@/components/admin/ProductBulkTable";
import { getResource } from "@/lib/admin/load";
import { loadRelationOptions } from "@/lib/admin/relations";
import type { RelationKey } from "@/lib/admin/resources";
import { requireStaff } from "@/lib/auth";
import { AVAILABILITY_LABEL, formatDate, formatPrice } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";

const PAGE = 50;

export default async function ResourceListPage({ params, searchParams }: PageProps<"/admin/[resource]">) {
  const [{ resource: key }, sp] = await Promise.all([params, searchParams]);
  const r = getResource(key);
  const profile = await requireStaff();
  const db = await serverClient();
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const status = typeof sp.statut === "string" ? sp.statut : "";
  const verif = typeof sp.verification === "string" ? sp.verification : "";
  const page = Math.max(0, Number(sp.page ?? 0) || 0);

  let query = db.from(r.table).select("*", { count: "exact" });
  for (const o of r.order) query = query.order(o.column, { ascending: o.ascending ?? true, nullsFirst: false });
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    query = query.or(r.searchColumns.map((c) => `${c}.ilike.%${safe}%`).join(","));
  }
  const hasStatus = r.list.some((c) => c.name === "status") || r.groups.some((g) => g.fields.some((f) => f.name === "status"));
  const hasVerif = r.groups.some((g) => g.fields.some((f) => f.name === "verification"));
  if (status && hasStatus) query = query.eq("status", status);
  if (verif && hasVerif) query = query.eq("verification", verif);
  const { data, count, error } = await query.range(page * PAGE, page * PAGE + PAGE - 1);
  const rows = (data ?? []) as Record<string, unknown>[];

  const relCols = r.list.filter((c) => c.kind === "relation");
  const relKeys = relCols.map((c) => r.groups.flatMap((g) => g.fields).find((f) => f.name === c.name)?.relation).filter(Boolean) as RelationKey[];
  const rel = await loadRelationOptions(relKeys);
  const relLabel = (col: string, v: unknown) => {
    const f = r.groups.flatMap((g) => g.fields).find((x) => x.name === col);
    return (f?.relation && rel[f.relation]?.find((o) => o.value === v)?.label) || "—";
  };
  const cell = (c: (typeof r.list)[number], row: Record<string, unknown>) => {
    const v = row[c.name];
    switch (c.kind) {
      case "status":
      case "verification":
        return <Badge value={String(v)} />;
      case "bool":
        return v ? "Oui" : "—";
      case "price":
        return formatPrice(v as number) ?? <span className="text-cocoa-soft">Nous contacter</span>;
      case "relation":
        return v ? relLabel(c.name, v) : "—";
      case "color":
        return <span className="inline-block size-5 rounded-full border border-cocoa/10" style={{ background: String(v ?? "#fff") }} />;
      case "date":
        return v ? formatDate(String(v), { dateStyle: "medium" }) : "—";
      default:
        if (c.name === "availability") return AVAILABILITY_LABEL[String(v)] ?? String(v ?? "");
        return String(v ?? "—");
    }
  };
  const canCreate = r.creatable !== false;
  const qs = (patch: Record<string, string | number>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { statut: status } : {}), ...(verif ? { verification: verif } : {}) });
    for (const [k, v] of Object.entries(patch)) p.set(k, String(v));
    return `?${p}`;
  };

  return (
    <>
      <PageHeader
        title={r.label}
        description={r.description}
        actions={
          <>
            {r.key === "produits" ? <Link href="/admin/import-export" className={btnSecondary}>Importer / exporter</Link> : null}
            {canCreate ? <Link href={`/admin/${r.key}/nouveau`} className={btnPrimary}><Plus className="size-4" /> {r.feminine ? "Nouvelle" : "Nouveau"} {r.singular}</Link> : null}
          </>
        }
      />
      {sp.supprime ? <p role="status" className="mb-4 rounded-sm border border-line bg-ivory px-4 py-2 text-sm">Élément supprimé.</p> : null}
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <label htmlFor="list-q" className="sr-only">Rechercher</label>
        <input id="list-q" name="q" defaultValue={q} placeholder="Rechercher…" className={`${inputCls} max-w-xs`} />
        {hasStatus ? (
          <select name="statut" defaultValue={status} className={`${inputCls} w-auto`} aria-label="Filtrer par statut">
            <option value="">Tous les statuts</option>
            <option value="draft">Brouillons</option>
            <option value="published">Publiés</option>
            <option value="archived">Archivés</option>
          </select>
        ) : null}
        {hasVerif ? (
          <select name="verification" defaultValue={verif} className={`${inputCls} w-auto`} aria-label="Filtrer par vérification">
            <option value="">Toute vérification</option>
            <option value="a_valider">À valider</option>
            <option value="source_tierce">Source tierce</option>
            <option value="verifie">Vérifié</option>
            <option value="rejete">Rejeté</option>
          </select>
        ) : null}
        <button type="submit" className={btnSecondary}>Filtrer</button>
      </form>
      {error ? <p role="alert" className="text-sm text-[#7d2430]">{error.message}</p> : null}

      {r.key === "produits" ? (
        <ProductBulkTable
          rows={rows.map((row) => ({ id: String(row.id), cells: r.list.map((c) => cell(c, row)) }))}
          headers={r.list.map((c) => c.label)}
          isAdmin={profile.role === "admin"}
        />
      ) : (
        <div className="overflow-x-auto rounded-sm border border-line bg-ivory">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-cocoa-soft">
              <tr>{r.list.map((c) => <th key={c.name} scope="col" className="px-4 py-3 font-medium">{c.label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={String(row.id)} className="hover:bg-white">
                  {r.list.map((c, i) => (
                    <td key={c.name} className="px-4 py-3 align-middle">
                      {i === 0 || (i === 1 && r.list[0].kind === "color") ? (
                        <Link href={`/admin/${r.key}/${row.id}`} className="font-medium underline-offset-4 hover:underline">{cell(c, row)}</Link>
                      ) : cell(c, row)}
                    </td>
                  ))}
                </tr>
              ))}
              {!rows.length ? <tr><td colSpan={r.list.length} className="px-4 py-10 text-center text-cocoa-soft">Aucun élément.</td></tr> : null}
            </tbody>
          </table>
        </div>
      )}
      {(count ?? 0) > PAGE ? (
        <nav aria-label="Pagination" className="mt-4 flex items-center gap-3 text-sm">
          {page > 0 ? <Link href={qs({ page: page - 1 })} className={btnSecondary}>Précédent</Link> : null}
          <span>Page {page + 1} / {Math.ceil((count ?? 0) / PAGE)}</span>
          {(page + 1) * PAGE < (count ?? 0) ? <Link href={qs({ page: page + 1 })} className={btnSecondary}>Suivant</Link> : null}
        </nav>
      ) : null}
    </>
  );
}
