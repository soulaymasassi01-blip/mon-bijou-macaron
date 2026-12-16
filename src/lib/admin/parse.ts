import { parsePriceToMillimes } from "@/lib/format";
import { allFields, type Resource } from "@/lib/admin/resources";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
/** Colonnes numériques NOT NULL : une saisie vide reprend la valeur par défaut SQL. */
const NUMBER_DEFAULTS: Record<string, number> = { sort_order: 0, featured_order: 0, min_flavors: 1, message_max_length: 200 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Convertit un FormData en ligne SQL selon la configuration de la ressource,
 * avec validation serveur complète. Retourne les erreurs champ par champ.
 */
export function parseResourceForm(resource: Resource, form: FormData, opts: { isEdit: boolean; isAdmin: boolean }) {
  const row: Record<string, unknown> = {};
  const errors: Record<string, string> = {};

  for (const f of allFields(resource)) {
    if (opts.isEdit && f.readOnlyOnEdit) continue;
    if (f.adminOnly && !opts.isAdmin) continue;
    const raw = form.get(f.name);
    const str = typeof raw === "string" ? raw.trim() : "";

    const fail = (msg: string) => {
      errors[f.name] = msg;
    };

    if (f.type === "boolean") {
      row[f.name] = raw === "on" || raw === "true";
      continue;
    }
    if (!str) {
      if (f.required) fail("Champ obligatoire");
      row[f.name] =
        f.type === "tags" || f.type === "hours" ? []
        : f.type === "json" ? {}
        : f.type === "number" && f.name in NUMBER_DEFAULTS ? NUMBER_DEFAULTS[f.name]
        : null;
      continue;
    }
    if (f.maxLength && str.length > f.maxLength) {
      fail(`${f.maxLength} caractères maximum`);
      continue;
    }
    switch (f.type) {
      case "text":
      case "textarea":
        row[f.name] = str;
        break;
      case "slug":
        if (!SLUG.test(str)) fail("Lettres minuscules, chiffres et tirets uniquement");
        else row[f.name] = str;
        break;
      case "url":
        try {
          const u = new URL(str);
          if (!["http:", "https:"].includes(u.protocol)) throw new Error();
          if (resource.key === "instagram" && !/^https:\/\/(www\.)?instagram\.com\//.test(str)) fail("L'adresse doit commencer par https://www.instagram.com/");
          else row[f.name] = str;
        } catch {
          fail("Adresse web invalide");
        }
        break;
      case "number": {
        const n = Number(str.replace(",", "."));
        if (!Number.isFinite(n)) fail("Nombre invalide");
        else if (f.min !== undefined && n < f.min) fail(`Minimum ${f.min}`);
        else if (f.max !== undefined && n > f.max) fail(`Maximum ${f.max}`);
        else if (!["latitude", "longitude"].includes(f.name) && !Number.isInteger(n)) fail("Nombre entier attendu");
        else row[f.name] = n;
        break;
      }
      case "price": {
        const m = parsePriceToMillimes(str);
        if (m === null) row[f.name] = null;
        else if (Number.isNaN(m)) fail("Prix invalide (ex. : 43,000)");
        else row[f.name] = m;
        break;
      }
      case "select":
        if (f.options && !f.options.some((o) => o.value === str)) fail("Valeur non autorisée");
        else row[f.name] = str;
        break;
      case "relation":
      case "media":
        if (!UUID.test(str)) fail("Sélection invalide");
        else row[f.name] = str;
        break;
      case "color":
        if (!HEX.test(str)) fail("Couleur au format #RRGGBB");
        else row[f.name] = str.toUpperCase();
        break;
      case "date":
        if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) fail("Date invalide");
        else row[f.name] = str;
        break;
      case "datetime": {
        // Saisie locale (heure de Tunis, UTC+1, sans heure d'été)
        const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(str) ? str : `${str}:00+01:00`);
        if (Number.isNaN(d.getTime())) fail("Date invalide");
        else row[f.name] = d.toISOString();
        break;
      }
      case "tags":
        row[f.name] = str.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 30);
        break;
      case "hours":
      case "json":
        try {
          const v = JSON.parse(str);
          if (f.type === "hours") {
            if (!Array.isArray(v) || v.some((h) => typeof h?.days !== "string" || typeof h?.hours !== "string")) throw new Error();
            row[f.name] = v.filter((h: { days: string; hours: string }) => h.days.trim() || h.hours.trim()).slice(0, 14);
          } else {
            if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Error();
            row[f.name] = v;
          }
        } catch {
          fail("Format invalide");
        }
        break;
    }
  }

  // Règles transverses
  if (row.status === "published" && "verification" in row && row.verification !== "verifie") {
    errors.status = "Pour publier, passez d'abord la vérification à « Vérifié ».";
  }
  const pairs: [string, string][] = [["publish_at", "unpublish_at"], ["starts_at", "ends_at"]];
  for (const [a, b] of pairs) {
    if (row[a] && row[b] && String(row[b]) <= String(row[a])) errors[b] = "Doit être postérieure à la date de début";
  }
  if (resource.key === "coffrets" && row.max_flavors && row.min_flavors && Number(row.max_flavors) < Number(row.min_flavors)) {
    errors.max_flavors = "Doit être supérieur ou égal au minimum";
  }
  return { row, errors };
}
