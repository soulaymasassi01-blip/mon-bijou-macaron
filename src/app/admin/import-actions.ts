"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/auth";
import { planPriceUpdate, planProductImport, type ImportRow } from "@/lib/admin/import";

const MAX_ROWS = 2000;

export type ImportResult = {
  ok: boolean;
  message?: string;
  applied?: boolean;
  created?: number;
  updated?: number;
  skipped?: number;
  errors?: { line: number; slug: string; messages: string[] }[];
  preview?: { line: number; slug: string; action: string; warnings: string[]; before?: string; after?: string }[];
};

export async function importProducts(rows: ImportRow[], mode: "create_update" | "create_only", apply: boolean): Promise<ImportResult> {
  try {
    const { db, profile } = await assertStaff();
    if (!Array.isArray(rows) || rows.length === 0) return { ok: false, message: "Fichier vide." };
    if (rows.length > MAX_ROWS) return { ok: false, message: `${MAX_ROWS} lignes maximum par import.` };
    const [{ data: prods }, { data: cats }] = await Promise.all([
      db.from("products").select("id,slug,status,verification"),
      db.from("categories").select("id,slug"),
    ]);
    const bySlug = new Map((prods ?? []).map((p) => [p.slug, p]));
    const plan = planProductImport(rows, {
      existingSlugs: new Set(bySlug.keys()),
      categorySlugs: new Map((cats ?? []).map((c) => [c.slug, c.id])),
      mode,
    });
    const preview = plan.items.map((i) => ({ line: i.line, slug: i.slug, action: i.action, warnings: [...i.warnings] }));
    // Un produit déjà publié ne peut pas redescendre en vérification non confirmée via import
    for (const it of plan.items) {
      const cur = bySlug.get(it.slug);
      if (it.action === "update" && cur?.status === "published" && it.data.verification && it.data.verification !== "verifie") {
        it.action = "skip";
        const p = preview.find((x) => x.line === it.line)!;
        p.action = "skip";
        p.warnings.push("produit publié : dépubliez-le avant de changer sa vérification");
      }
    }
    if (!apply || plan.errors.length) {
      return { ok: plan.errors.length === 0, applied: false, errors: plan.errors, preview, message: plan.errors.length ? "Corrigez les erreurs avant d'importer." : "Aperçu prêt." };
    }
    let created = 0, updated = 0;
    const failures: { line: number; slug: string; messages: string[] }[] = [];
    const creates = plan.items.filter((i) => i.action === "create").map((i) => ({ ...i.data, created_by: profile.id, updated_by: profile.id }));
    if (creates.length) {
      const { error, count } = await db.from("products").insert(creates, { count: "exact" });
      if (error) failures.push({ line: 0, slug: "*", messages: ["Création : " + error.message] });
      else created = count ?? creates.length;
    }
    for (const it of plan.items.filter((i) => i.action === "update")) {
      const { slug, ...patch } = it.data;
      void slug;
      const { error } = await db.from("products").update({ ...patch, updated_by: profile.id }).eq("slug", it.slug);
      if (error) failures.push({ line: it.line, slug: it.slug, messages: [error.message] });
      else updated++;
    }
    revalidatePath("/", "layout");
    return {
      ok: failures.length === 0, applied: true, created, updated,
      skipped: plan.items.filter((i) => i.action === "skip").length,
      errors: failures, preview,
      message: `${created} créé(s), ${updated} mis à jour${failures.length ? `, ${failures.length} échec(s)` : ""}.`,
    };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function updatePrices(rows: ImportRow[], apply: boolean): Promise<ImportResult> {
  try {
    const { db } = await assertStaff();
    if (!Array.isArray(rows) || rows.length === 0) return { ok: false, message: "Fichier vide." };
    if (rows.length > MAX_ROWS) return { ok: false, message: `${MAX_ROWS} lignes maximum.` };
    const plan = planPriceUpdate(rows);
    const { data: prods } = await db.from("products").select("id,slug,price_millimes,verification,product_variants(id,name,price_millimes)");
    const bySlug = new Map((prods ?? []).map((p) => [p.slug, p]));
    const fmt = (m: number | null | undefined) => (m === null || m === undefined ? "—" : (m / 1000).toFixed(3).replace(".", ",") + " DT");
    const errors = [...plan.errors];
    const preview: NonNullable<ImportResult["preview"]> = [];
    const ops: (() => Promise<string | null>)[] = [];
    for (const it of plan.items) {
      const p = bySlug.get(it.slug);
      if (!p) { errors.push({ line: it.line, slug: it.slug, messages: ["produit introuvable"] }); continue; }
      if (p.verification !== "verifie" && it.price_millimes !== null) {
        errors.push({ line: it.line, slug: it.slug, messages: ["produit non vérifié : prix refusé"] }); continue;
      }
      if (it.variant) {
        const v = (p.product_variants as { id: string; name: string; price_millimes: number | null }[]).find((x) => x.name.toLowerCase() === it.variant!.toLowerCase());
        if (!v) { errors.push({ line: it.line, slug: it.slug, messages: [`variante « ${it.variant} » introuvable`] }); continue; }
        preview.push({ line: it.line, slug: `${it.slug} / ${v.name}`, action: "update", warnings: [], before: fmt(v.price_millimes), after: fmt(it.price_millimes) });
        ops.push(async () => (await db.from("product_variants").update({ price_millimes: it.price_millimes }).eq("id", v.id)).error?.message ?? null);
      } else {
        preview.push({ line: it.line, slug: it.slug, action: "update", warnings: [], before: fmt(p.price_millimes), after: fmt(it.price_millimes) });
        ops.push(async () => (await db.from("products").update({ price_millimes: it.price_millimes }).eq("id", p.id)).error?.message ?? null);
      }
    }
    if (!apply || errors.length) return { ok: errors.length === 0, applied: false, preview, errors, message: errors.length ? "Corrigez les erreurs avant d'appliquer." : "Aperçu prêt." };
    const results = await Promise.all(ops.map((op) => op()));
    const failed = results.filter(Boolean).length;
    revalidatePath("/", "layout");
    return { ok: failed === 0, applied: true, updated: results.length - failed, preview, errors: [], message: `${results.length - failed} prix mis à jour${failed ? `, ${failed} échec(s)` : ""}.` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
