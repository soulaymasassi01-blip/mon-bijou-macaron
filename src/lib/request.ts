import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** Empreinte anonymisée de l'IP (jamais stockée en clair) pour la limitation anti-spam. */
export async function ipHash() {
  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnue";
  return createHash("sha256").update(`${process.env.IP_HASH_SALT ?? "mbm"}:${ip}`).digest("hex").slice(0, 32);
}

/** Pot de miel + délai minimal de remplissage : filtre la majorité des robots. */
export function looksLikeBot(form: FormData) {
  if (String(form.get("website") ?? "") !== "") return true;
  const started = Number(form.get("_t") ?? 0);
  return !started || Date.now() - started < 2500;
}
