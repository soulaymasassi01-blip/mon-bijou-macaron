import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { formatDate, INQUIRY_STATUS_LABEL } from "@/lib/format";
import { mergeSettings } from "@/lib/settings";
import { Badge, Card, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Tableau de bord" };

type Stats = Record<string, number>;
const ACTION: Record<string, string> = { insert: "Création", update: "Modification", delete: "Suppression" };
const TABLE: Record<string, string> = {
  products: "produit", product_variants: "variante", product_images: "photo produit", categories: "catégorie", collections: "collection",
  flavors: "saveur", gift_boxes: "coffret", occasions: "occasion", stores: "boutique", media: "média", homepage_sections: "section d'accueil",
  banners: "annonce", instagram_posts: "publication Instagram", quote_requests: "demande de devis", contact_messages: "message",
  site_settings: "paramètres", profiles: "utilisateur",
};

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const profile = await requireStaff();
  const sp = await searchParams;
  const db = await serverClient();
  const [{ data: stats }, { data: quotes }, { data: messages }, { data: settingsRows }, { count: stores }, audit] = await Promise.all([
    db.rpc("dashboard_stats"),
    db.from("quote_requests").select("id,full_name,request_type,status,created_at").order("created_at", { ascending: false }).limit(5),
    db.from("contact_messages").select("id,full_name,subject,status,created_at").order("created_at", { ascending: false }).limit(5),
    db.from("site_settings").select("key,value"),
    db.from("stores").select("id", { count: "exact", head: true }).eq("status", "published"),
    profile.role === "admin"
      ? db.from("audit_logs").select("id,actor_email,action,table_name,created_at").order("created_at", { ascending: false }).limit(8)
      : Promise.resolve({ data: null }),
  ]);
  const s = (stats ?? {}) as Stats;
  const settings = mergeSettings(settingsRows ?? []);

  const checklist = [
    { done: Boolean(settings.identity.logo_media_id), label: "Logo officiel importé", href: "/admin/parametres#identite" },
    { done: Boolean(settings.contact.phone || settings.contact.email), label: "Coordonnées vérifiées publiées", href: "/admin/parametres#contact" },
    { done: (stores ?? 0) > 0, label: "Au moins une boutique vérifiée et publiée", href: "/admin/boutiques" },
    { done: (s.products_published ?? 0) > 0, label: "Au moins un produit vérifié et publié", href: "/admin/produits" },
    { done: (s.media ?? 0) > 0, label: "Photos officielles dans la médiathèque", href: "/admin/medias" },
    { done: Boolean(settings.legal.published), label: "Mentions légales complétées et publiées", href: "/admin/parametres#legal" },
    { done: Boolean(settings.theme.is_official), label: "Palette de couleurs validée par la marque", href: "/admin/parametres#theme" },
  ];

  const tiles = [
    { label: "Produits publiés", value: s.products_published, sub: `${s.products ?? 0} au total`, href: "/admin/produits?statut=published" },
    { label: "Brouillons", value: s.products_draft, sub: "non visibles sur le site", href: "/admin/produits?statut=draft" },
    { label: "À valider", value: s.products_to_validate, sub: "informations à confirmer", href: "/admin/produits?verification=a_valider" },
    { label: "Indisponibles", value: s.products_unavailable, sub: "produits marqués indisponibles", href: "/admin/produits" },
    { label: "Demandes de devis", value: s.quotes_new, sub: `nouvelles · ${s.quotes_total ?? 0} au total`, href: "/admin/demandes?onglet=devis" },
    { label: "Messages", value: s.messages_new, sub: `nouveaux · ${s.messages_total ?? 0} au total`, href: "/admin/demandes?onglet=messages" },
    { label: "Médias", value: s.media, sub: "fichiers en médiathèque", href: "/admin/medias" },
    { label: "Instagram", value: s.instagram_to_process, sub: "publications à traiter", href: "/admin/instagram" },
  ];

  return (
    <>
      <PageHeader title={`Bonjour${profile.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}`} description="Vue d'ensemble du site et des demandes clients." />
      {sp.erreur === "droits" ? (
        <p role="alert" className="mb-6 rounded-sm border border-champagne/50 bg-champagne/10 px-4 py-3 text-sm">Cette page est réservée aux administrateurs.</p>
      ) : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-sm border border-line bg-ivory p-4 transition-colors hover:border-cocoa">
            <p className="text-xs uppercase tracking-[0.14em] text-cocoa-soft">{t.label}</p>
            <p className="mt-2 font-display text-4xl leading-none">{t.value ?? 0}</p>
            <p className="mt-2 text-xs text-cocoa-soft">{t.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="Avant la mise en ligne" description="Éléments à fournir ou valider par la marque. Rien n'est publié sans vérification.">
          <ul className="space-y-2">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-center gap-3 rounded-sm px-2 py-1.5 text-sm hover:bg-cream">
                  {c.done ? <CheckCircle2 className="size-4 text-pistachio-deep" aria-hidden /> : <Circle className="size-4 text-cocoa-soft" aria-hidden />}
                  <span className={c.done ? "text-cocoa-soft line-through" : ""}>{c.label}</span>
                  <span className="sr-only">{c.done ? "(fait)" : "(à faire)"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Dernières demandes">
          {(quotes?.length ?? 0) + (messages?.length ?? 0) === 0 ? (
            <p className="text-sm text-cocoa-soft">Aucune demande pour le moment. Les demandes envoyées depuis le site apparaîtront ici.</p>
          ) : (
            <ul className="divide-y divide-line">
              {[
                ...(quotes ?? []).map((q) => ({ ...q, kind: "devis", title: `Devis · ${q.request_type}` })),
                ...(messages ?? []).map((m) => ({ ...m, kind: "messages", title: m.subject || "Message" })),
              ]
                .sort((a, b) => b.created_at.localeCompare(a.created_at))
                .slice(0, 8)
                .map((r) => (
                  <li key={r.id}>
                    <Link href={`/admin/demandes/${r.kind}/${r.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-rose-deep">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{r.full_name}</span>
                        <span className="block truncate text-xs text-cocoa-soft">{r.title} · {formatDate(r.created_at, { dateStyle: "medium", timeStyle: "short" })}</span>
                      </span>
                      <Badge value={r.status} label={INQUIRY_STATUS_LABEL[r.status]} />
                    </Link>
                  </li>
                ))}
            </ul>
          )}
          <Link href="/admin/demandes" className="mt-4 inline-flex items-center gap-1 text-sm underline">Toutes les demandes <ArrowRight className="size-3.5" aria-hidden /></Link>
        </Card>

        {audit.data ? (
          <Card title="Activité récente" className="xl:col-span-2">
            {audit.data.length === 0 ? (
              <p className="text-sm text-cocoa-soft">Aucune modification enregistrée.</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {audit.data.map((a) => (
                  <li key={a.id} className="flex flex-wrap gap-x-3 py-2">
                    <span className="text-cocoa-soft">{formatDate(a.created_at, { dateStyle: "short", timeStyle: "short" })}</span>
                    <span>{a.actor_email ?? "Système"}</span>
                    <span className="text-cocoa-soft">{ACTION[a.action] ?? a.action} · {TABLE[a.table_name] ?? a.table_name}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/journal" className="mt-4 inline-flex items-center gap-1 text-sm underline">Journal complet <ArrowRight className="size-3.5" aria-hidden /></Link>
          </Card>
        ) : null}
      </div>
      {!stats ? (
        <p className="mt-6 flex items-center gap-2 text-sm text-[#7d2430]"><AlertTriangle className="size-4" aria-hidden /> Statistiques indisponibles : vérifiez que les migrations SQL ont été appliquées.</p>
      ) : null}
    </>
  );
}
