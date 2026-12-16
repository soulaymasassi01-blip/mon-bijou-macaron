/** Les prix sont stockés en millimes entiers : 1 DT = 1 000 millimes. */
export function formatPrice(millimes: number | null | undefined): string | null {
  if (millimes === null || millimes === undefined || !Number.isFinite(millimes)) return null;
  const dinars = Math.trunc(millimes / 1000);
  const rest = Math.abs(millimes % 1000);
  const intPart = new Intl.NumberFormat("fr-FR").format(dinars).replace(/ | /g, " ");
  return `${intPart},${String(rest).padStart(3, "0")} DT`;
}

/**
 * Convertit une saisie en dinars (« 18 », « 18,5 », « 18.500 », « 18,500 DT »)
 * en millimes. Retourne null si vide, NaN si invalide.
 */
export function parsePriceToMillimes(input: string | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const cleaned = String(input).replace(/dt|tnd|dinars?/gi, "").replace(/\s| | /g, "").trim();
  if (cleaned === "") return null;
  if (!/^\d+([.,]\d{1,3})?$/.test(cleaned)) return Number.NaN;
  const [int, dec = ""] = cleaned.split(/[.,]/);
  return Number(int) * 1000 + Number(dec.padEnd(3, "0"));
}

export function millimesToInput(millimes: number | null | undefined): string {
  if (millimes === null || millimes === undefined) return "";
  return `${Math.trunc(millimes / 1000)},${String(millimes % 1000).padStart(3, "0")}`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}

export function formatDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = { dateStyle: "long" }) {
  if (!value) return "";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Tunis", ...opts }).format(new Date(value));
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function whatsappHref(number: string, message: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const AVAILABILITY_LABEL: Record<string, string> = {
  disponible: "Disponible",
  sur_commande: "Sur commande",
  indisponible: "Momentanément indisponible",
  saisonnier: "Édition saisonnière",
};

export const VERIFICATION_LABEL: Record<string, string> = {
  a_valider: "À valider",
  source_tierce: "Source tierce — à valider",
  verifie: "Vérifié",
  rejete: "Rejeté",
};

export const STATUS_LABEL: Record<string, string> = {
  draft: "Brouillon",
  published: "Publié",
  archived: "Archivé",
};

export const INQUIRY_STATUS_LABEL: Record<string, string> = {
  nouveau: "Nouveau",
  en_cours: "En cours",
  contacte: "Contacté",
  devis_envoye: "Devis envoyé",
  traite: "Traité",
  archive: "Archivé",
};

export const LIFECYCLE_LABEL: Record<string, string> = {
  actuel: "Création actuelle",
  saisonnier: "Collection saisonnière",
  ancienne_creation: "Ancienne création",
};
