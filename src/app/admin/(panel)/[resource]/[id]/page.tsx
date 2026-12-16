import { notFound } from "next/navigation";
import { GiftBoxPanels } from "@/components/admin/GiftBoxPanels";
import { InstagramPanel } from "@/components/admin/InstagramPanel";
import { ProductPanels } from "@/components/admin/ProductPanels";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { Badge, PageHeader } from "@/components/admin/ui";
import { clientResource, getResource, loadFormContext } from "@/lib/admin/load";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";
import type { Media } from "@/lib/types";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function EditResourcePage({ params, searchParams }: PageProps<"/admin/[resource]/[id]">) {
  const [{ resource: key, id }, sp] = await Promise.all([params, searchParams]);
  const r = getResource(key);
  if (!UUID.test(id)) notFound();
  const profile = await requireStaff();
  const db = await serverClient();
  const { data: record } = await db.from(r.table).select("*").eq("id", id).maybeSingle();
  if (!record) notFound();
  const ctx = await loadFormContext(r, record);
  const title = String(record[r.titleField] ?? r.singular);

  let extra: React.ReactNode = null;
  if (r.key === "produits") {
    const [imgs, vars, fl, co, oc, flavors, collections, occasions] = await Promise.all([
      db.from("product_images").select("media_id,is_cover,sort_order,media:media(*)").eq("product_id", id).order("sort_order"),
      db.from("product_variants").select("*").eq("product_id", id).order("sort_order"),
      db.from("product_flavors").select("flavor_id").eq("product_id", id),
      db.from("product_collections").select("collection_id").eq("product_id", id),
      db.from("product_occasions").select("occasion_id").eq("product_id", id),
      db.from("flavors").select("id,name,color_hex,status").order("sort_order"),
      db.from("collections").select("id,name,status").order("sort_order"),
      db.from("occasions").select("id,name,is_active").order("sort_order"),
    ]);
    extra = (
      <ProductPanels
        productId={id}
        images={((imgs.data ?? []) as unknown as { media: Media; is_cover: boolean }[]).filter((i) => i.media).map((i) => ({ media: i.media, is_cover: i.is_cover }))}
        variants={vars.data ?? []}
        selected={{
          flavors: (fl.data ?? []).map((x) => x.flavor_id),
          collections: (co.data ?? []).map((x) => x.collection_id),
          occasions: (oc.data ?? []).map((x) => x.occasion_id),
        }}
        options={{
          flavors: (flavors.data ?? []).map((f) => ({ value: f.id, label: f.name + (f.status !== "published" ? " (non publiée)" : ""), color: f.color_hex })),
          collections: (collections.data ?? []).map((c) => ({ value: c.id, label: c.name + (c.status !== "published" ? " (non publiée)" : "") })),
          occasions: (occasions.data ?? []).map((o) => ({ value: o.id, label: o.name + (!o.is_active ? " (inactive)" : "") })),
        }}
      />
    );
  } else if (r.key === "coffrets") {
    const [fl, opts, flavors] = await Promise.all([
      db.from("gift_box_flavors").select("flavor_id").eq("gift_box_id", id),
      db.from("gift_box_options").select("*").eq("gift_box_id", id).order("sort_order"),
      db.from("flavors").select("id,name,color_hex,status").order("sort_order"),
    ]);
    extra = (
      <GiftBoxPanels
        boxId={id}
        selectedFlavors={(fl.data ?? []).map((x) => x.flavor_id)}
        flavorOptions={(flavors.data ?? []).map((f) => ({ value: f.id, label: f.name + (f.status !== "published" ? " (non publiée)" : ""), color: f.color_hex }))}
        options={opts.data ?? []}
      />
    );
  } else if (r.key === "instagram") {
    extra = <InstagramPanel postId={id} productId={(record.product_id as string) ?? null} />;
  }

  return (
    <>
      <PageHeader
        title={title}
        description={`Dernière modification : ${record.updated_at ? formatDate(record.updated_at, { dateStyle: "medium", timeStyle: "short" }) : "—"}`}
        back={{ href: `/admin/${r.key}`, label: r.label }}
        actions={
          <div className="flex gap-2">
            {record.status ? <Badge value={String(record.status)} /> : null}
            {record.verification ? <Badge value={String(record.verification)} /> : null}
          </div>
        }
      />
      {sp.cree ? <p role="status" className="mb-4 rounded-sm border border-pistachio-deep/30 bg-pistachio/20 px-4 py-2 text-sm">Créé avec succès. Complétez les informations ci-dessous.</p> : null}
      {sp.duplique ? <p role="status" className="mb-4 rounded-sm border border-pistachio-deep/30 bg-pistachio/20 px-4 py-2 text-sm">Copie créée en brouillon.</p> : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <ResourceForm
          resource={clientResource(r)}
          record={record}
          relationOptions={ctx.relationOptions}
          media={ctx.media}
          isAdmin={profile.role === "admin"}
          publicUrl={r.publicPath ? r.publicPath(record) : null}
        />
        {extra ? <div className="space-y-6">{extra}</div> : null}
      </div>
    </>
  );
}
