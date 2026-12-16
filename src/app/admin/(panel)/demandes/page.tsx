import Link from "next/link";
import { Download } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { formatDate, INQUIRY_STATUS_LABEL } from "@/lib/format";
import { Badge, btnSecondary, PageHeader } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export const metadata = { title: "Demandes clients" };

const TYPE_LABEL: Record<string, string> = {
  evenement: "Événement", entreprise: "Entreprise", personnalisation: "Personnalisation", coffret: "Coffret composé", produit: "Produit", autre: "Autre",
};

export default async function InquiriesPage({ searchParams }: PageProps<"/admin/demandes">) {
  await requireStaff();
  const sp = await searchParams;
  const tab = sp.onglet === "messages" ? "messages" : "devis";
  const status = typeof sp.statut === "string" && sp.statut in INQUIRY_STATUS_LABEL ? sp.statut : "";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const page = Math.max(0, Number(sp.page) || 0);
  const db = await serverClient();

  const table = tab === "devis" ? "quote_requests" : "contact_messages";
  const cols = tab === "devis" ? "id,full_name,company,phone,email,request_type,event_date,status,created_at" : "id,full_name,phone,email,subject,status,created_at";
  let query = db.from(table).select(cols, { count: "exact" }).order("created_at", { ascending: false }).range(page * 50, page * 50 + 49);
  if (status) query = query.eq("status", status);
  else query = query.neq("status", "archive");
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    query = query.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%,phone.ilike.%${safe}%`);
  }
  const { data, count, error } = await query;
  const rows = (data ?? []) as unknown as Record<string, string | null>[];
  const qs = (o: Record<string, string | number>) => {
    const p = new URLSearchParams({ onglet: tab, ...(status ? { statut: status } : {}), ...(q ? { q } : {}) });
    for (const [k, v] of Object.entries(o)) (v === "" ? p.delete(k) : p.set(k, String(v)));
    return `/admin/demandes?${p}`;
  };

  return (
    <>
      <PageHeader
        title="Demandes clients"
        description="Demandes de devis et messages envoyés depuis le site. Données personnelles : à traiter avec confidentialité."
        actions={<a href={`/admin/demandes/export?type=${tab}${status ? `&statut=${status}` : ""}`} className={btnSecondary}><Download className="size-4" aria-hidden />Exporter (CSV)</a>}
      />
      <div role="tablist" className="mb-4 flex gap-1 border-b border-line">
        {(["devis", "messages"] as const).map((t) => (
          <Link key={t} role="tab" aria-selected={tab === t} href={`/admin/demandes?onglet=${t}`}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm", tab === t ? "border-cocoa font-medium" : "border-transparent text-cocoa-soft hover:text-cocoa")}>
            {t === "devis" ? "Demandes de devis" : "Messages de contact"}
          </Link>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap items-end gap-3" action="/admin/demandes">
        <input type="hidden" name="onglet" value={tab} />
        <label className="text-sm">Recherche<input name="q" defaultValue={q} placeholder="Nom, e-mail, téléphone" className="mt-1 block w-64 rounded-sm border border-line bg-white px-3 py-2" /></label>
        <label className="text-sm">Statut
          <select name="statut" defaultValue={status} className="mt-1 block rounded-sm border border-line bg-white px-3 py-2">
            <option value="">Tous (hors archivés)</option>
            {Object.entries(INQUIRY_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button className={btnSecondary}>Filtrer</button>
      </form>
      {error ? <p role="alert" className="text-sm text-[#7d2430]">{error.message}</p> : null}
      <div className="overflow-x-auto rounded-sm border border-line bg-ivory">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-[0.12em] text-cocoa-soft">
            <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Nom</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">{tab === "devis" ? "Type" : "Objet"}</th><th className="px-4 py-3">Statut</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-cocoa-soft">Aucune demande ne correspond.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-cream">
                <td className="whitespace-nowrap px-4 py-3 text-cocoa-soft">{formatDate(r.created_at, { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="px-4 py-3"><Link href={`/admin/demandes/${tab}/${r.id}`} className="font-medium underline-offset-2 hover:underline">{r.full_name}</Link>{r.company ? <span className="block text-xs text-cocoa-soft">{r.company}</span> : null}</td>
                <td className="px-4 py-3">{r.phone}<span className="block text-xs text-cocoa-soft">{r.email}</span></td>
                <td className="px-4 py-3">{tab === "devis" ? TYPE_LABEL[r.request_type ?? ""] ?? r.request_type : r.subject}{r.event_date ? <span className="block text-xs text-cocoa-soft">Le {formatDate(r.event_date)}</span> : null}</td>
                <td className="px-4 py-3"><Badge value={r.status ?? ""} label={INQUIRY_STATUS_LABEL[r.status ?? ""]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(count ?? 0) > 50 ? (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-cocoa-soft">{count} demandes</span>
          <span className="flex gap-2">
            {page > 0 ? <Link className={btnSecondary} href={qs({ page: page - 1 })}>Précédent</Link> : null}
            {(page + 1) * 50 < (count ?? 0) ? <Link className={btnSecondary} href={qs({ page: page + 1 })}>Suivant</Link> : null}
          </span>
        </nav>
      ) : null}
    </>
  );
}
