import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { btnSecondary, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Journal" };

const ACTION: Record<string, string> = { insert: "Création", update: "Modification", delete: "Suppression" };
const IGNORED = new Set(["updated_at", "created_at"]);

function summarize(action: string, changes: unknown): string {
  if (!changes || typeof changes !== "object") return "";
  const c = changes as Record<string, unknown>;
  if (action === "update") {
    const keys = Object.keys(c).filter((k) => !IGNORED.has(k));
    return keys.length ? `Champs : ${keys.slice(0, 8).join(", ")}${keys.length > 8 ? "…" : ""}` : "";
  }
  return String(c.name ?? c.title ?? c.slug ?? c.key ?? c.email ?? c.full_name ?? c.message ?? "");
}

export default async function JournalPage({ searchParams }: PageProps<"/admin/journal">) {
  await requireAdmin();
  const sp = await searchParams;
  const page = Math.max(0, Number(sp.page) || 0);
  const table = typeof sp.table === "string" ? sp.table.replace(/[^a-z_]/g, "") : "";
  const db = await serverClient();
  let q = db.from("audit_logs").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(page * 100, page * 100 + 99);
  if (table) q = q.eq("table_name", table);
  const { data, count } = await q;
  const link = (p: number) => `/admin/journal?page=${p}${table ? `&table=${table}` : ""}`;
  return (
    <>
      <PageHeader title="Journal des modifications" description="Toutes les créations, modifications et suppressions, avec leur auteur. Lecture seule." />
      <form className="mb-4 flex items-end gap-3" action="/admin/journal">
        <label className="text-sm">Table<input name="table" defaultValue={table} placeholder="ex. products" className="mt-1 block rounded-sm border border-line bg-white px-3 py-2" /></label>
        <button className={btnSecondary}>Filtrer</button>
      </form>
      <div className="overflow-x-auto rounded-sm border border-line bg-ivory">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-[0.12em] text-cocoa-soft">
            <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Auteur</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Élément</th><th className="px-4 py-3">Détail</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(data ?? []).length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-cocoa-soft">Aucune entrée.</td></tr> : (data ?? []).map((a) => (
              <tr key={a.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-cocoa-soft">{formatDate(a.created_at, { dateStyle: "short", timeStyle: "medium" })}</td>
                <td className="px-4 py-2.5">{a.actor_email ?? "Système"}</td>
                <td className="px-4 py-2.5">{ACTION[a.action] ?? a.action}</td>
                <td className="px-4 py-2.5"><Link className="underline-offset-2 hover:underline" href={`/admin/journal?table=${a.table_name}`}>{a.table_name}</Link></td>
                <td className="max-w-[360px] truncate px-4 py-2.5 text-cocoa-soft">{summarize(a.action, a.changes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
        <span className="text-cocoa-soft">{count ?? 0} entrées</span>
        <span className="flex gap-2">
          {page > 0 ? <Link className={btnSecondary} href={link(page - 1)}>Plus récentes</Link> : null}
          {(page + 1) * 100 < (count ?? 0) ? <Link className={btnSecondary} href={link(page + 1)}>Plus anciennes</Link> : null}
        </span>
      </nav>
    </>
  );
}
