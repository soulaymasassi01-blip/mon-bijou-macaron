"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertStaff } from "@/lib/auth";
import { RESOURCES } from "@/lib/admin/resources";
import { parseResourceForm } from "@/lib/admin/parse";
import { slugify } from "@/lib/format";

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string> };

const UUID = /^[0-9a-f-]{36}$/i;

function friendlyDbError(error: { code?: string; message?: string; details?: string }): string {
  if (error.code === "23505") return "Cette valeur existe déjà (identifiant / slug / URL en double).";
  if (error.code === "23514") {
    if (error.message?.includes("published_verified")) return "Pour publier, la vérification doit être « Vérifié ».";
    return "Une valeur ne respecte pas les règles (dates, nombres…).";
  }
  if (error.code === "23503") return "Élément lié introuvable ou encore utilisé ailleurs.";
  if (error.code === "42501" || error.message?.includes("row-level security")) return "Vous n'avez pas les droits pour cette action.";
  return error.message ?? "Erreur inattendue.";
}

function refreshSite() {
  revalidatePath("/", "layout");
}

export async function saveResource(resourceKey: string, id: string | null, _prev: ActionState, form: FormData): Promise<ActionState> {
  const resource = RESOURCES[resourceKey];
  if (!resource) return { ok: false, message: "Ressource inconnue." };
  if (id && !UUID.test(id)) return { ok: false, message: "Identifiant invalide." };
  let ctx;
  try {
    ctx = await assertStaff();
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const { row, errors } = parseResourceForm(resource, form, { isEdit: Boolean(id), isAdmin: ctx.profile.role === "admin" });
  if (Object.keys(errors).length) return { ok: false, errors, message: "Merci de corriger les champs indiqués." };

  if (resource.table === "products") row.updated_by = ctx.profile.id;
  if (resource.table === "products" && !id) row.created_by = ctx.profile.id;

  let newId = id;
  if (id) {
    const { error } = await ctx.db.from(resource.table).update(row).eq("id", id);
    if (error) return { ok: false, message: friendlyDbError(error) };
  } else {
    const { data, error } = await ctx.db.from(resource.table).insert(row).select("id").single();
    if (error) return { ok: false, message: friendlyDbError(error) };
    newId = (data as { id: string }).id;
  }
  refreshSite();
  if (!id) redirect(`/admin/${resource.key}/${newId}?cree=1`);
  return { ok: true, message: "Modifications enregistrées." };
}

export async function deleteResource(resourceKey: string, id: string): Promise<ActionState> {
  const resource = RESOURCES[resourceKey];
  if (!resource || !resource.deletable || !UUID.test(id)) return { ok: false, message: "Action impossible." };
  let ctx;
  try {
    ctx = await assertStaff(resource.deletable === "admin");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const { error, count } = await ctx.db.from(resource.table).delete({ count: "exact" }).eq("id", id);
  if (error) return { ok: false, message: friendlyDbError(error) };
  if (!count) return { ok: false, message: "Suppression refusée (droits insuffisants)." };
  refreshSite();
  redirect(`/admin/${resource.key}?supprime=1`);
}

/** Duplique un produit (sans images) en brouillon, avec ses variantes et liaisons. */
export async function duplicateProduct(id: string): Promise<ActionState> {
  if (!UUID.test(id)) return { ok: false, message: "Identifiant invalide." };
  const { db, profile } = await assertStaff();
  const { data: p } = await db.from("products").select("*").eq("id", id).single();
  if (!p) return { ok: false, message: "Produit introuvable." };
  const { id: _id, created_at: _c, updated_at: _u, published_at: _p, ...rest } = p as Record<string, unknown>;
  void _id; void _c; void _u; void _p;
  const copy = {
    ...rest,
    name: `${p.name} (copie)`,
    slug: `${slugify(String(p.slug))}-copie-${Date.now().toString(36)}`.slice(0, 80),
    status: "draft",
    is_featured: false,
    created_by: profile.id,
    updated_by: profile.id,
  };
  const { data: created, error } = await db.from("products").insert(copy).select("id").single();
  if (error) return { ok: false, message: friendlyDbError(error) };
  const nid = (created as { id: string }).id;
  const [{ data: variants }, { data: flavors }, { data: cols }, { data: occs }, { data: imgs }] = await Promise.all([
    db.from("product_variants").select("name,price_millimes,piece_count,weight_grams,is_available,sort_order").eq("product_id", id),
    db.from("product_flavors").select("flavor_id").eq("product_id", id),
    db.from("product_collections").select("collection_id,sort_order").eq("product_id", id),
    db.from("product_occasions").select("occasion_id").eq("product_id", id),
    db.from("product_images").select("media_id,sort_order,is_cover").eq("product_id", id),
  ]);
  await Promise.all([
    variants?.length ? db.from("product_variants").insert(variants.map((v) => ({ ...v, product_id: nid }))) : null,
    flavors?.length ? db.from("product_flavors").insert(flavors.map((v) => ({ ...v, product_id: nid }))) : null,
    cols?.length ? db.from("product_collections").insert(cols.map((v) => ({ ...v, product_id: nid }))) : null,
    occs?.length ? db.from("product_occasions").insert(occs.map((v) => ({ ...v, product_id: nid }))) : null,
    imgs?.length ? db.from("product_images").insert(imgs.map((v) => ({ ...v, product_id: nid }))) : null,
  ]);
  redirect(`/admin/produits/${nid}?duplique=1`);
}

const BULK_PATCHES: Record<string, Record<string, unknown>> = {
  publish: { status: "published" },
  draft: { status: "draft" },
  archive: { status: "archived" },
  feature: { is_featured: true },
  unfeature: { is_featured: false },
  available: { availability: "disponible" },
  unavailable: { availability: "indisponible" },
  verify: { verification: "verifie" },
};

/** Modifications groupées sur une sélection de produits. */
export async function bulkProducts(ids: string[], op: string): Promise<ActionState> {
  const patch = BULK_PATCHES[op];
  const valid = ids.filter((i) => UUID.test(i)).slice(0, 500);
  if (!patch || !valid.length) return { ok: false, message: "Sélection ou action invalide." };
  const { db, profile } = await assertStaff();
  if (op === "publish") {
    const { data: notVerified } = await db.from("products").select("name").in("id", valid).neq("verification", "verifie");
    if (notVerified?.length) {
      return { ok: false, message: `Publication impossible : ${notVerified.length} produit(s) non vérifié(s) (${notVerified.slice(0, 3).map((p) => p.name).join(", ")}…).` };
    }
  }
  const { error, count } = await db.from("products").update({ ...patch, updated_by: profile.id }, { count: "exact" }).in("id", valid);
  if (error) return { ok: false, message: friendlyDbError(error) };
  refreshSite();
  return { ok: true, message: `${count ?? valid.length} produit(s) mis à jour.` };
}

// ---------------------------------------------------------------------------
// Liaisons produit (saveurs, collections, occasions), variantes, images
// ---------------------------------------------------------------------------
const LINK_TABLES = {
  flavors: { table: "product_flavors", col: "flavor_id" },
  collections: { table: "product_collections", col: "collection_id" },
  occasions: { table: "product_occasions", col: "occasion_id" },
} as const;

export async function setProductLinks(productId: string, kind: keyof typeof LINK_TABLES, ids: string[]): Promise<ActionState> {
  if (!UUID.test(productId) || !(kind in LINK_TABLES)) return { ok: false, message: "Requête invalide." };
  const { db } = await assertStaff();
  const { table, col } = LINK_TABLES[kind];
  const clean = [...new Set(ids.filter((i) => UUID.test(i)))];
  const del = await db.from(table).delete().eq("product_id", productId);
  if (del.error) return { ok: false, message: friendlyDbError(del.error) };
  if (clean.length) {
    const ins = await db.from(table).insert(clean.map((id) => ({ product_id: productId, [col]: id })));
    if (ins.error) return { ok: false, message: friendlyDbError(ins.error) };
  }
  refreshSite();
  return { ok: true, message: "Associations enregistrées." };
}

export async function setGiftBoxFlavors(boxId: string, ids: string[]): Promise<ActionState> {
  if (!UUID.test(boxId)) return { ok: false, message: "Requête invalide." };
  const { db } = await assertStaff();
  const clean = [...new Set(ids.filter((i) => UUID.test(i)))];
  await db.from("gift_box_flavors").delete().eq("gift_box_id", boxId);
  if (clean.length) {
    const { error } = await db.from("gift_box_flavors").insert(clean.map((flavor_id) => ({ gift_box_id: boxId, flavor_id })));
    if (error) return { ok: false, message: friendlyDbError(error) };
  }
  refreshSite();
  return { ok: true, message: "Saveurs autorisées enregistrées." };
}

type VariantInput = { id?: string; name: string; sku?: string | null; price_millimes: number | null; piece_count: number | null; weight_grams: number | null; is_available: boolean };

export async function saveVariants(productId: string, variants: VariantInput[]): Promise<ActionState> {
  if (!UUID.test(productId)) return { ok: false, message: "Requête invalide." };
  const { db } = await assertStaff();
  const rows = variants.slice(0, 50).map((v, i) => ({
    product_id: productId,
    name: String(v.name ?? "").trim().slice(0, 120),
    sku: v.sku ? String(v.sku).trim().slice(0, 60) : null,
    price_millimes: v.price_millimes != null && Number.isInteger(v.price_millimes) && v.price_millimes >= 0 ? v.price_millimes : null,
    piece_count: v.piece_count && Number.isInteger(v.piece_count) && v.piece_count > 0 ? v.piece_count : null,
    weight_grams: v.weight_grams && Number.isInteger(v.weight_grams) && v.weight_grams > 0 ? v.weight_grams : null,
    is_available: Boolean(v.is_available),
    sort_order: i,
  }));
  if (rows.some((r) => !r.name)) return { ok: false, message: "Chaque variante doit avoir un nom." };
  const del = await db.from("product_variants").delete().eq("product_id", productId);
  if (del.error) return { ok: false, message: friendlyDbError(del.error) };
  if (rows.length) {
    const { error } = await db.from("product_variants").insert(rows);
    if (error) return { ok: false, message: friendlyDbError(error) };
  }
  refreshSite();
  return { ok: true, message: "Variantes enregistrées." };
}

export async function saveGiftBoxOptions(boxId: string, options: { name: string; kind: string; price_millimes: number | null; is_available: boolean }[]): Promise<ActionState> {
  if (!UUID.test(boxId)) return { ok: false, message: "Requête invalide." };
  const { db } = await assertStaff();
  const kinds = ["format", "ruban", "emballage", "carte", "personnalisation", "autre"];
  const rows = options.slice(0, 30).map((o, i) => ({
    gift_box_id: boxId,
    name: String(o.name ?? "").trim().slice(0, 120),
    kind: kinds.includes(o.kind) ? o.kind : "autre",
    price_millimes: o.price_millimes != null && Number.isInteger(o.price_millimes) && o.price_millimes >= 0 ? o.price_millimes : null,
    is_available: Boolean(o.is_available),
    sort_order: i,
  }));
  if (rows.some((r) => !r.name)) return { ok: false, message: "Chaque option doit avoir un nom." };
  await db.from("gift_box_options").delete().eq("gift_box_id", boxId);
  if (rows.length) {
    const { error } = await db.from("gift_box_options").insert(rows);
    if (error) return { ok: false, message: friendlyDbError(error) };
  }
  refreshSite();
  return { ok: true, message: "Options enregistrées." };
}

export async function setProductImages(productId: string, mediaIds: string[], coverId: string | null): Promise<ActionState> {
  if (!UUID.test(productId)) return { ok: false, message: "Requête invalide." };
  const { db } = await assertStaff();
  const clean = [...new Set(mediaIds.filter((i) => UUID.test(i)))].slice(0, 30);
  const del = await db.from("product_images").delete().eq("product_id", productId);
  if (del.error) return { ok: false, message: friendlyDbError(del.error) };
  if (clean.length) {
    const cover = coverId && clean.includes(coverId) ? coverId : clean[0];
    const { error } = await db.from("product_images").insert(clean.map((media_id, i) => ({ product_id: productId, media_id, sort_order: i, is_cover: media_id === cover })));
    if (error) return { ok: false, message: friendlyDbError(error) };
  }
  refreshSite();
  return { ok: true, message: "Galerie enregistrée." };
}

// ---------------------------------------------------------------------------
// Instagram → produit brouillon
// ---------------------------------------------------------------------------
export async function createDraftFromInstagram(postId: string): Promise<ActionState> {
  if (!UUID.test(postId)) return { ok: false, message: "Requête invalide." };
  const { db, profile } = await assertStaff();
  const { data: post } = await db.from("instagram_posts").select("*").eq("id", postId).single();
  if (!post) return { ok: false, message: "Publication introuvable." };
  const name = `Création Instagram du ${post.posted_at ?? new Date().toISOString().slice(0, 10)} — à nommer`;
  const { data: created, error } = await db
    .from("products")
    .insert({
      name,
      slug: `a-nommer-${Date.now().toString(36)}`,
      description: post.caption,
      status: "draft",
      verification: "a_valider",
      source_url: post.url,
      source_published_at: post.posted_at,
      internal_notes: "Créé depuis le module Instagram. Valider le nom, le prix et les informations avant publication.",
      created_by: profile.id,
      updated_by: profile.id,
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: friendlyDbError(error) };
  const pid = (created as { id: string }).id;
  if (post.media_id) await db.from("product_images").insert({ product_id: pid, media_id: post.media_id, is_cover: true });
  await db.from("instagram_posts").update({ product_id: pid, processing_status: "associe" }).eq("id", postId);
  redirect(`/admin/produits/${pid}?cree=1`);
}
