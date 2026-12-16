"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/auth";
import { SUPABASE_URL } from "@/lib/env";
import { mergeVitrine, vitrineSchema, VITRINE_SECTIONS, type VitrineSection } from "@/lib/vitrine";

export type VitrineState = { ok: boolean; message: string; errors?: string[] };

/** Toutes les adresses de photo d'une section. */
function imagesOf(value: unknown): string[] {
  const out: string[] = [];
  const walk = (v: unknown, key = "") => {
    if (typeof v === "string") { if (/image|logo/.test(key) && v) out.push(v); }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(value);
  return out;
}

/**
 * Enregistre une section du site vitrine. Ouvert aux administrateurs et aux éditeurs.
 * Les photos doivent venir du site (/img/…) ou de la médiathèque, avec des droits « autorisés ».
 */
export async function saveVitrine(section: VitrineSection, value: unknown): Promise<VitrineState> {
  try {
    if (!VITRINE_SECTIONS.includes(section)) return { ok: false, message: "Section inconnue." };
    const { db, profile } = await assertStaff();
    const parsed = vitrineSchema.shape[section].safeParse(value);
    if (!parsed.success) {
      return {
        ok: false,
        message: "Certains champs sont à corriger.",
        errors: parsed.error.issues.slice(0, 12).map((i) => `${describePath(section, i.path)} : ${i.message}`),
      };
    }
    const data = parsed.data;

    // Contrôles de cohérence
    const errors: string[] = [];
    if (section === "products") {
      const ids = new Set<string>();
      for (const p of data as { id: string; name: string }[]) {
        if (ids.has(p.id)) errors.push(`Identifiant en double : ${p.id}`);
        ids.add(p.id);
      }
    }
    if (section === "categories") {
      const keys = new Set<string>();
      for (const c of data as { key: string }[]) {
        if (keys.has(c.key)) errors.push(`Catégorie en double : ${c.key}`);
        keys.add(c.key);
      }
    }
    if (section === "sizes") {
      const counts = (data as { count: number }[]).map((s) => s.count);
      if (new Set(counts).size !== counts.length) errors.push("Deux coffrets ont le même nombre de macarons.");
    }
    if (section === "shops") {
      for (const s of data as { name: string; open_hour: number; close_hour: number }[]) {
        if (s.close_hour <= s.open_hour) errors.push(`${s.name} : l'heure de fermeture doit suivre l'heure d'ouverture.`);
      }
    }

    // Photos : site (/img/…) ou médiathèque, droits autorisés
    const storagePrefix = `${SUPABASE_URL}/storage/v1/object/public/`;
    const urls = [...new Set(imagesOf(data).filter((u) => u.startsWith("https://")))];
    const paths: string[] = [];
    for (const u of urls) {
      if (!u.startsWith(storagePrefix)) { errors.push(`Photo hors médiathèque refusée : ${u.slice(0, 80)}`); continue; }
      const rest = u.slice(storagePrefix.length).split("/");
      paths.push(rest.slice(1).map(decodeURIComponent).join("/"));
    }
    if (paths.length) {
      const { data: rows, error } = await db.from("media").select("path,rights_status").in("path", paths);
      if (error) return { ok: false, message: "Vérification des photos impossible : " + error.message };
      const ok = new Set((rows ?? []).filter((r) => r.rights_status === "autorise").map((r) => r.path));
      for (const p of paths) if (!ok.has(p)) errors.push(`Photo non autorisée (droits à vérifier dans la médiathèque) : ${p}`);
    }
    if (errors.length) return { ok: false, message: "Certains éléments sont à corriger.", errors: errors.slice(0, 12) };

    const { data: existing, error: readError } = await db.from("site_settings").select("value").eq("key", "vitrine").maybeSingle();
    if (readError) return { ok: false, message: "Lecture impossible : " + readError.message };
    const current = (existing?.value && typeof existing.value === "object" ? existing.value : {}) as Record<string, unknown>;
    const next = { ...current, [section]: data };
    // La valeur complète doit rester lisible par le site
    mergeVitrine(next);
    const { error } = await db
      .from("site_settings")
      .upsert({ key: "vitrine", value: next, is_public: true, updated_by: profile.id });
    if (error) return { ok: false, message: "Enregistrement impossible : " + error.message };
    revalidatePath("/vitrine");
    revalidatePath("/");
    return { ok: true, message: "Enregistré. Le site est mis à jour." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

/** Remet une section à son contenu d'origine (celui de la maquette). */
export async function resetVitrineSection(section: VitrineSection): Promise<VitrineState> {
  try {
    if (!VITRINE_SECTIONS.includes(section)) return { ok: false, message: "Section inconnue." };
    const { db, profile } = await assertStaff();
    const { data: existing } = await db.from("site_settings").select("value").eq("key", "vitrine").maybeSingle();
    const next = { ...((existing?.value as Record<string, unknown>) ?? {}) };
    delete next[section];
    const { error } = await db.from("site_settings").upsert({ key: "vitrine", value: next, is_public: true, updated_by: profile.id });
    if (error) return { ok: false, message: "Enregistrement impossible : " + error.message };
    revalidatePath("/vitrine");
    revalidatePath("/");
    return { ok: true, message: "Contenu d'origine rétabli." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

const FIELD: Record<string, string> = {
  id: "identifiant", name: "nom", category: "catégorie", price: "prix", description: "description", image: "photo",
  key: "identifiant", shell: "couleur de coque", filling: "couleur de garniture", count: "nombre", open_hour: "ouverture",
  close_hour: "fermeture", map_url: "lien itinéraire", phone: "téléphone", instagram: "Instagram", facebook_url: "Facebook",
  glovo_url: "Glovo",
};
function describePath(section: string, path: PropertyKey[]): string {
  const parts = path.map((p) => (typeof p === "number" ? `ligne ${p + 1}` : FIELD[String(p)] ?? String(p)));
  return parts.length ? parts.join(", ") : section;
}
