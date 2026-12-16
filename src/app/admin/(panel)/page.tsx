import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, ExternalLink } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { mergeVitrine } from "@/lib/vitrine";
import { Card, PageHeader, btnPrimary, btnSecondary } from "@/components/admin/ui";

export const metadata = { title: "Tableau de bord" };

const ACTION: Record<string, string> = { insert: "Création", update: "Modification", delete: "Suppression" };
const TABLE: Record<string, string> = {
  media: "médiathèque", site_settings: "site vitrine / paramètres", profiles: "utilisateur",
};

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const profile = await requireStaff();
  const sp = await searchParams;
  const db = await serverClient();
  const [{ data: row }, { count: media }, { count: mediaToCheck }, audit] = await Promise.all([
    db.from("site_settings").select("value,updated_at").eq("key", "vitrine").maybeSingle(),
    db.from("media").select("id", { count: "exact", head: true }),
    db.from("media").select("id", { count: "exact", head: true }).neq("rights_status", "autorise"),
    profile.role === "admin"
      ? db.from("audit_logs").select("id,actor_email,action,table_name,created_at").order("created_at", { ascending: false }).limit(8)
      : Promise.resolve({ data: null }),
  ]);
  const v = mergeVitrine(row?.value);
  const visible = v.products.filter((p) => p.visible);
  const known = new Set(v.categories.map((c) => c.key));
  const orphans = visible.filter((p) => !known.has(p.category)).length;
  const noPhoto = visible.filter((p) => !p.image).length;
  const edited = row?.value && typeof row.value === "object" && Object.keys(row.value).length > 0;

  const tiles = [
    { label: "Produits en vitrine", value: visible.length, sub: `${v.products.length - visible.length} masqué(s)`, href: "/admin/vitrine" },
    { label: "Catégories", value: v.categories.length, sub: "filtres de la vitrine", href: "/admin/vitrine" },
    { label: "Parfums", value: v.flavors.length, sub: `coffrets de ${v.sizes.map((s) => s.count).join(", ")}`, href: "/admin/vitrine" },
    { label: "Médias", value: media ?? 0, sub: `${mediaToCheck ?? 0} aux droits à vérifier`, href: "/admin/medias" },
  ];

  const checklist = [
    { done: !v.texts.price_note, label: "Prix confirmés par la maison (retirer la mention « Prix provisoires »)", href: "/admin/vitrine" },
    { done: noPhoto === 0, label: noPhoto ? `${noPhoto} produit(s) visible(s) sans photo` : "Tous les produits visibles ont une photo", href: "/admin/vitrine" },
    { done: orphans === 0, label: orphans ? `${orphans} produit(s) dans une catégorie supprimée` : "Chaque produit est rangé dans une catégorie", href: "/admin/vitrine" },
    { done: (mediaToCheck ?? 0) === 0, label: "Droits de toutes les photos de la médiathèque confirmés", href: "/admin/medias" },
    { done: false, label: "Mentions légales (identité de l'entreprise, hébergeur) à fournir", href: "/admin/parametres#legal" },
  ];

  return (
    <>
      <PageHeader
        title={`Bonjour${profile.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}`}
        description="Le site public est la page vitrine : modifiez ses textes, produits, prix, parfums et boutiques dans « Site vitrine »."
        actions={<>
          <a href="/" target="_blank" rel="noreferrer" className={btnSecondary}><ExternalLink className="size-4" /> Voir le site</a>
          <Link href="/admin/vitrine" className={btnPrimary}>Modifier le site vitrine</Link>
        </>}
      />
      {sp.erreur === "droits" ? (
        <p role="alert" className="mb-6 rounded-sm border border-champagne/50 bg-champagne/10 px-4 py-3 text-sm">Cette page est réservée aux administrateurs.</p>
      ) : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-sm border border-line bg-ivory p-4 transition-colors hover:border-cocoa">
            <p className="text-xs uppercase tracking-[0.14em] text-cocoa-soft">{t.label}</p>
            <p className="mt-2 font-display text-4xl leading-none">{t.value}</p>
            <p className="mt-2 text-xs text-cocoa-soft">{t.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="À vérifier" description="Ce que la maison doit confirmer avant de considérer le site comme définitif.">
          <ul className="space-y-2">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-center gap-3 rounded-sm px-2 py-1.5 text-sm hover:bg-cream">
                  {c.done ? <CheckCircle2 className="size-4 shrink-0 text-pistachio-deep" aria-hidden /> : <Circle className="size-4 shrink-0 text-cocoa-soft" aria-hidden />}
                  <span className={c.done ? "text-cocoa-soft" : ""}>{c.label}</span>
                  <span className="sr-only">{c.done ? "(fait)" : "(à faire)"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Le site en un coup d'œil">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-cocoa-soft">Titre d&apos;accueil</dt><dd>{v.texts.hero_title}</dd>
            <dt className="text-cocoa-soft">Encart Noël</dt><dd>{v.texts.noel_visible ? "affiché" : "masqué"}</dd>
            <dt className="text-cocoa-soft">Boutiques</dt><dd>{v.shops.map((s) => s.name).join(" · ") || "aucune"}</dd>
            <dt className="text-cocoa-soft">Téléphone</dt><dd>{v.contact.phone}</dd>
            <dt className="text-cocoa-soft">Instagram</dt><dd>@{v.contact.instagram}</dd>
            <dt className="text-cocoa-soft">Dernière modification</dt>
            <dd>{edited && row?.updated_at ? formatDate(row.updated_at as string, { dateStyle: "medium", timeStyle: "short" }) : "contenu d'origine de la maquette"}</dd>
          </dl>
          <Link href="/admin/vitrine" className="mt-4 inline-flex items-center gap-1 text-sm underline">Modifier <ArrowRight className="size-3.5" aria-hidden /></Link>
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
    </>
  );
}
