import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { formatDate, telHref } from "@/lib/format";
import { Card, PageHeader } from "@/components/admin/ui";
import { InquiryForm } from "@/components/admin/InquiryForm";

const LABELS: Record<string, string> = {
  request_type: "Type de demande", company: "Entreprise", event_type: "Type d'événement", event_date: "Date souhaitée",
  guest_count: "Nombre d'invités", quantity: "Quantité", products_wanted: "Produits souhaités", budget: "Budget indicatif",
  colors: "Couleurs / thème", customization: "Personnalisation", subject: "Objet", message: "Message", source_page: "Page d'origine",
};

export async function InquiryDetail({ kind, id }: { kind: "devis" | "messages"; id: string }) {
  const profile = await requireStaff();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await serverClient();
  const { data } = await db.from(kind === "devis" ? "quote_requests" : "contact_messages").select("*, product:products(name,slug)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const r = data as Record<string, unknown> & { product?: { name: string; slug: string } | null };
  let imageUrl: string | null = null;
  if (typeof r.inspiration_path === "string") {
    const { data: signed } = await db.storage.from("demandes").createSignedUrl(r.inspiration_path, 600);
    imageUrl = signed?.signedUrl ?? null;
  }
  const payload = (r.payload ?? {}) as Record<string, unknown>;
  const composition = Array.isArray(payload.composition) ? (payload.composition as { name: string; quantity: number }[]) : null;

  return (
    <>
      <PageHeader title={String(r.full_name)} description={`Reçue le ${formatDate(String(r.created_at), { dateStyle: "full", timeStyle: "short" })}`} back={{ href: `/admin/demandes?onglet=${kind}`, label: "Demandes" }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title="Coordonnées">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {r.phone ? <div><dt className="text-cocoa-soft">Téléphone</dt><dd><a className="underline" href={telHref(String(r.phone))}>{String(r.phone)}</a></dd></div> : null}
              {r.email ? <div><dt className="text-cocoa-soft">E-mail</dt><dd><a className="underline" href={`mailto:${String(r.email)}`}>{String(r.email)}</a></dd></div> : null}
              <div><dt className="text-cocoa-soft">Consentement données</dt><dd>{r.consent ? "Oui" : "Non"}</dd></div>
              {r.product ? <div><dt className="text-cocoa-soft">Produit concerné</dt><dd><Link className="underline" href={`/produits/${r.product.slug}`} target="_blank">{r.product.name}</Link></dd></div> : null}
            </dl>
          </Card>
          <Card title="Demande">
            <dl className="space-y-3 text-sm">
              {Object.entries(LABELS).map(([k, label]) => {
                const v = r[k];
                if (v === null || v === undefined || v === "") return null;
                return <div key={k}><dt className="text-cocoa-soft">{label}</dt><dd className="whitespace-pre-line">{k === "event_date" ? formatDate(String(v)) : String(v)}</dd></div>;
              })}
            </dl>
            {composition ? (
              <div className="mt-4">
                <p className="text-sm text-cocoa-soft">Composition demandée{payload.box_name ? ` — ${String(payload.box_name)}` : ""}</p>
                <ul className="mt-1 list-inside list-disc text-sm">{composition.map((c, i) => <li key={i}>{c.quantity} × {c.name}</li>)}</ul>
              </div>
            ) : null}
            {imageUrl ? (
              <div className="mt-4">
                <p className="mb-2 text-sm text-cocoa-soft">Image d&apos;inspiration (lien valable 10 min)</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <a href={imageUrl} target="_blank" rel="noreferrer"><img src={imageUrl} alt="Image d'inspiration jointe par le client" className="max-h-80 rounded-sm border border-line" /></a>
              </div>
            ) : null}
          </Card>
        </div>
        <Card title="Suivi">
          <InquiryForm kind={kind} id={id} status={String(r.status)} notes={String(r.internal_notes ?? "")} canDelete={profile.role === "admin"} />
          {r.handled_at ? <p className="mt-3 text-xs text-cocoa-soft">Dernier traitement : {formatDate(String(r.handled_at), { dateStyle: "medium", timeStyle: "short" })}</p> : null}
        </Card>
      </div>
    </>
  );
}
