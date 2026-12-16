/**
 * Nettoyage des variables d'environnement saisies à la main (Vercel, .env).
 * Tolère les erreurs de copie courantes : espaces, guillemets, « https:// »
 * oublié, barre oblique finale. Sans dépendance : utilisé aussi par next.config.ts.
 */

/** Retire les espaces et les guillemets qui entourent la valeur. */
export function cleanEnvValue(value: string | undefined | null): string {
  let v = (value ?? "").trim();
  if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
    v = v.slice(1, -1).trim();
  }
  return v;
}

/**
 * Normalise une adresse : ajoute https:// si le protocole manque et retire la
 * barre oblique finale. Retourne "" si la valeur est vide ou n'est pas une URL.
 */
export function normalizeEnvUrl(value: string | undefined | null): string {
  let v = cleanEnvValue(value);
  if (!v) return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    return `${u.origin}${u.pathname}`.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

/** Clé publique Supabase plausible : ASCII, jeton JWT ou clé « publishable ». */
export function isPlausiblePublicKey(key: string): boolean {
  if (!key || !/^[\x21-\x7e]+$/.test(key)) return false;
  return key.startsWith("sb_publishable_") || /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key);
}

/** Clé serveur plausible : ASCII, jeton JWT ou clé « secret ». */
export function isPlausibleSecretKey(key: string): boolean {
  if (!key || !/^[\x21-\x7e]+$/.test(key)) return false;
  return key.startsWith("sb_secret_") || /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key);
}
