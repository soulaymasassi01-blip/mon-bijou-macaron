import { parsePriceToMillimes, slugify } from "@/lib/format";

/** Colonnes d'import/export des produits (CSV et JSON). */
export const PRODUCT_COLUMNS = [
  "slug", "name", "category_slug", "product_type", "lifecycle", "availability", "verification",
  "price_dt", "piece_count", "weight_grams", "format", "colors", "short_description", "description",
  "is_new", "source_url", "internal_notes", "status",
] as const;

const TYPES = ["macaron", "coffret", "assortiment", "creation", "evenementiel", "autre"];
const LIFECYCLES = ["actuel", "saisonnier", "ancienne_creation"];
const AVAIL = ["disponible", "sur_commande", "indisponible", "saisonnier"];
const VERIF = ["a_valider", "source_tierce", "verifie", "rejete"];

export type ImportRow = Record<string, unknown>;
export type RowIssue = { line: number; slug: string; messages: string[] };
export type PreparedProduct = { line: number; slug: string; action: "create" | "update" | "skip"; data: Record<string, unknown>; warnings: string[] };
export type ImportPlan = { items: PreparedProduct[]; errors: RowIssue[] };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());
const bool = (v: unknown) => ["1", "true", "oui", "vrai", "yes", "x"].includes(str(v).toLowerCase());
function int(v: unknown, field: string, errs: string[]) {
  const s = str(v);
  if (!s) return null;
  if (!/^\d+$/.test(s) || Number(s) <= 0) { errs.push(`${field} : entier positif attendu`); return null; }
  return Number(s);
}

/**
 * Prépare un import : validation, doublons dans le fichier, correspondance avec
 * l'existant (par slug). Fonction pure — réutilisée côté client (aperçu) et
 * côté serveur (application), qui revalide toujours.
 *
 * Règles de sûreté : un produit créé par import est toujours en brouillon ; un
 * import ne publie jamais ; les prix ne sont acceptés que si la vérification
 * vaut « verifie » (sinon ils sont ignorés avec un avertissement).
 */
export function planProductImport(
  rows: ImportRow[],
  ctx: { existingSlugs: Set<string>; categorySlugs: Map<string, string>; mode: "create_update" | "create_only" },
): ImportPlan {
  const items: PreparedProduct[] = [];
  const errors: RowIssue[] = [];
  const seen = new Map<string, number>();
  rows.forEach((row, i) => {
    const line = i + 2; // ligne 1 = en-têtes
    const errs: string[] = [];
    const warnings: string[] = [];
    const name = str(row.name);
    const slug = str(row.slug) || slugify(name);
    if (!name) errs.push("name : obligatoire");
    else if (name.length > 160) errs.push("name : 160 caractères maximum");
    if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errs.push("slug : invalide (minuscules, chiffres, tirets)");
    if (seen.has(slug)) errs.push(`doublon dans le fichier (ligne ${seen.get(slug)})`);
    else seen.set(slug, line);

    const data: Record<string, unknown> = { slug, name };
    const pick = (field: string, allowed: string[], fallback?: string) => {
      const v = str(row[field]);
      if (!v) { if (fallback) data[field] = fallback; return; }
      if (!allowed.includes(v)) errs.push(`${field} : valeur « ${v} » inconnue (${allowed.join(", ")})`);
      else data[field] = v;
    };
    const exists = ctx.existingSlugs.has(slug);
    pick("product_type", TYPES, exists ? undefined : "autre");
    pick("lifecycle", LIFECYCLES, exists ? undefined : "actuel");
    pick("availability", AVAIL, exists ? undefined : "disponible");
    pick("verification", VERIF, exists ? undefined : "a_valider");

    const cat = str(row.category_slug);
    if (cat) {
      const id = ctx.categorySlugs.get(cat);
      if (!id) errs.push(`category_slug : catégorie « ${cat} » introuvable`);
      else data.category_id = id;
    }
    const price = str(row.price_dt);
    if (price) {
      const m = parsePriceToMillimes(price);
      if (m === null || Number.isNaN(m)) errs.push("price_dt : format attendu 18,500");
      else if (data.verification !== "verifie") warnings.push("prix ignoré : seule une information vérifiée peut porter un prix");
      else data.price_millimes = m;
    }
    const pc = int(row.piece_count, "piece_count", errs);
    if (pc !== null) data.piece_count = pc;
    const wg = int(row.weight_grams, "weight_grams", errs);
    if (wg !== null) data.weight_grams = wg;
    for (const f of ["format", "short_description", "description", "internal_notes"]) {
      const v = str(row[f]);
      if (v) data[f] = v.slice(0, f === "description" ? 10000 : 2000);
    }
    const src = str(row.source_url);
    if (src) {
      if (!/^https?:\/\/\S+$/.test(src)) errs.push("source_url : URL invalide");
      else data.source_url = src;
    }
    const colors = Array.isArray(row.colors) ? row.colors.map(String) : str(row.colors) ? str(row.colors).split(/[|,]/).map((c) => c.trim()).filter(Boolean) : null;
    if (colors) data.colors = colors.slice(0, 12);
    if (str(row.is_new)) data.is_new = bool(row.is_new);
    if (str(row.status) && str(row.status) !== "draft") warnings.push("statut ignoré : la publication se fait dans l'administration après vérification");

    if (errs.length) { errors.push({ line, slug, messages: errs }); return; }
    const action = exists ? (ctx.mode === "create_only" ? "skip" : "update") : "create";
    if (action === "skip") warnings.push("existe déjà — ignoré (mode création seule)");
    if (action === "create") data.status = "draft";
    items.push({ line, slug, action, data, warnings });
  });
  return { items, errors };
}

export type PricePlanItem = { line: number; slug: string; price_millimes: number | null; variant?: string };

/** Mise à jour groupée des prix : colonnes slug ; price_dt ; (variant facultatif). Vide = retirer le prix. */
export function planPriceUpdate(rows: ImportRow[]): { items: PricePlanItem[]; errors: RowIssue[] } {
  const items: PricePlanItem[] = [];
  const errors: RowIssue[] = [];
  rows.forEach((row, i) => {
    const line = i + 2;
    const slug = str(row.slug);
    const raw = str(row.price_dt ?? row.prix);
    const m = parsePriceToMillimes(raw);
    const errs: string[] = [];
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errs.push("slug invalide");
    if (Number.isNaN(m)) errs.push("prix invalide (format 18,500)");
    if (errs.length) errors.push({ line, slug, messages: errs });
    else items.push({ line, slug, price_millimes: m, variant: str(row.variant) || undefined });
  });
  return { items, errors };
}
