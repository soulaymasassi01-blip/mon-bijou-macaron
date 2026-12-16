"use server";

import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { publicClient } from "@/lib/supabase/public";
import { adminClient } from "@/lib/supabase/admin";
import { ipHash, looksLikeBot } from "@/lib/request";
import { boxRequestSchema, contactSchema, quoteSchema, zodErrors, type FormState } from "@/lib/validation";

const GENERIC_ERROR = "Votre demande n'a pas pu être envoyée. Merci de réessayer dans un instant.";
const RATE_ERROR = "Vous avez envoyé plusieurs demandes récemment. Merci de réessayer un peu plus tard.";
const SUCCESS = "Merci ! Votre demande a bien été reçue. Nous revenons vers vous très vite.";

async function productIdFromSlug(slug?: string) {
  if (!slug) return null;
  const db = publicClient();
  const { data } = (await db?.from("products").select("id").eq("slug", slug).maybeSingle()) ?? { data: null };
  return (data as { id: string } | null)?.id ?? null;
}

function dbError(error: { code?: string; message?: string } | null): FormState {
  if (error?.code === "P0429" || error?.message?.includes("trop de demandes")) return { ok: false, message: RATE_ERROR };
  console.error("[form]", error);
  return { ok: false, message: GENERIC_ERROR };
}

export async function submitContact(_: FormState, form: FormData): Promise<FormState> {
  if (looksLikeBot(form)) return { ok: true, message: SUCCESS };
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Merci de vérifier les champs indiqués." };
  const db = publicClient();
  if (!db) return { ok: false, message: GENERIC_ERROR };
  const d = parsed.data;
  const productId = await productIdFromSlug(d.product_slug);
  const variante = String(form.get("variante") ?? "").slice(0, 120);
  const { error } = await db.rpc("submit_contact_message", {
    p_full_name: d.full_name,
    p_email: d.email || null,
    p_phone: d.phone || null,
    p_subject: d.subject ?? (variante ? `Variante : ${variante}` : null),
    p_message: d.message,
    p_product_id: productId,
    p_source_page: String(form.get("source") ?? "/contact"),
    p_consent: true,
    p_ip_hash: await ipHash(),
  });
  if (error) return dbError(error);
  return { ok: true, message: SUCCESS };
}

const MAX_UPLOAD = 4 * 1024 * 1024;

/** Valide (signature réelle), ré-encode en WebP (supprime métadonnées et contenus cachés) puis dépose en privé. */
async function storeInspiration(file: File): Promise<{ path?: string; error?: string }> {
  if (file.size > MAX_UPLOAD) return { error: "L'image dépasse 4 Mo." };
  const buf = Buffer.from(await file.arrayBuffer());
  let meta;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    return { error: "Le fichier n'est pas une image valide." };
  }
  if (!meta.format || !["jpeg", "png", "webp", "heif", "avif"].includes(meta.format)) {
    return { error: "Formats acceptés : JPG, PNG, WebP, HEIC." };
  }
  const admin = adminClient();
  if (!admin) return { error: "Le dépôt d'image n'est pas encore activé : décrivez votre inspiration dans le message." };
  const out = await sharp(buf).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  const path = `inspirations/${randomUUID()}.webp`;
  const { error } = await admin.storage.from("demandes").upload(path, out, { contentType: "image/webp", upsert: false });
  if (error) {
    console.error("[upload]", error);
    return { error: "L'image n'a pas pu être envoyée." };
  }
  return { path };
}

export async function submitQuote(_: FormState, form: FormData): Promise<FormState> {
  if (looksLikeBot(form)) return { ok: true, message: SUCCESS };
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Merci de vérifier les champs indiqués." };
  const db = publicClient();
  if (!db) return { ok: false, message: GENERIC_ERROR };

  let inspiration_path: string | undefined;
  const file = form.get("inspiration");
  if (file instanceof File && file.size > 0) {
    const res = await storeInspiration(file);
    if (res.error) return { ok: false, errors: { inspiration: res.error }, message: res.error };
    inspiration_path = res.path;
  }
  const { product_slug, consent: _consent, ...d } = parsed.data;
  void _consent;
  const { error } = await db.rpc("submit_quote_request", {
    p: {
      ...d,
      email: d.email || null,
      product_id: await productIdFromSlug(product_slug),
      inspiration_path,
      source_page: String(form.get("source") ?? ""),
      consent: true,
    },
    p_ip_hash: await ipHash(),
  });
  if (error) return dbError(error);
  return { ok: true, message: SUCCESS };
}

export async function submitBoxRequest(_: FormState, form: FormData): Promise<FormState> {
  if (looksLikeBot(form)) return { ok: true, message: SUCCESS };
  const parsed = boxRequestSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error), message: "Merci de vérifier les champs indiqués." };
  const db = publicClient();
  if (!db) return { ok: false, message: GENERIC_ERROR };
  const d = parsed.data;

  // Revalidation serveur de la composition par rapport aux règles publiées
  const { data: box } = await db
    .from("gift_boxes")
    .select("id,name,capacity,max_flavors,max_per_flavor,min_flavors,allow_custom_composition,allow_message,message_max_length,price_millimes,flavors:gift_box_flavors(flavor_id),options:gift_box_options(id,name,price_millimes,is_available)")
    .eq("slug", d.box_slug)
    .maybeSingle();
  if (!box || !box.allow_custom_composition) return { ok: false, message: "Ce coffret n'est pas disponible à la composition." };

  let composition: Record<string, number>;
  try {
    composition = JSON.parse(d.composition);
  } catch {
    return { ok: false, message: "Composition invalide." };
  }
  const allowed = new Set((box.flavors as { flavor_id: string }[]).map((f) => f.flavor_id));
  const entries = Object.entries(composition).filter(([, n]) => Number(n) > 0);
  const total = entries.reduce((s, [, n]) => s + Number(n), 0);
  if (entries.some(([id, n]) => !allowed.has(id) || !Number.isInteger(Number(n)))) return { ok: false, message: "Saveur non disponible pour ce coffret." };
  if (total !== box.capacity) return { ok: false, message: `Le coffret doit contenir exactement ${box.capacity} macarons.` };
  if (entries.length < box.min_flavors) return { ok: false, message: `Choisissez au moins ${box.min_flavors} saveur(s).` };
  if (box.max_flavors && entries.length > box.max_flavors) return { ok: false, message: `Maximum ${box.max_flavors} saveurs.` };
  if (box.max_per_flavor && entries.some(([, n]) => Number(n) > box.max_per_flavor!)) return { ok: false, message: `Maximum ${box.max_per_flavor} macarons par saveur.` };
  if (d.gift_message && (!box.allow_message || d.gift_message.length > box.message_max_length)) return { ok: false, message: "Message personnalisé non accepté ou trop long." };

  const { data: flavors } = await db.from("flavors").select("id,name").in("id", entries.map(([id]) => id));
  const names = new Map((flavors ?? []).map((f: { id: string; name: string }) => [f.id, f.name]));
  const optionIds = (d.options ?? "").split(",").filter(Boolean);
  const chosenOptions = (box.options as { id: string; name: string; is_available: boolean }[]).filter((o) => o.is_available && optionIds.includes(o.id));

  const summary = entries.map(([id, n]) => `${n} × ${names.get(id) ?? "?"}`).join(", ");
  const { error } = await db.rpc("submit_quote_request", {
    p: {
      request_type: "coffret",
      full_name: d.full_name,
      phone: d.phone,
      email: d.email || null,
      event_date: d.event_date || null,
      products_wanted: `${box.name} (${box.capacity} macarons) : ${summary}`,
      customization: [chosenOptions.length ? `Options : ${chosenOptions.map((o) => o.name).join(", ")}` : "", d.gift_message ? `Message à inscrire : « ${d.gift_message} »` : ""].filter(Boolean).join("\n") || null,
      message: d.message ?? null,
      payload: { box_id: box.id, box_name: box.name, composition: entries.map(([id, n]) => ({ flavor_id: id, flavor: names.get(id), quantity: Number(n) })), options: chosenOptions.map((o) => o.name), gift_message: d.gift_message ?? null },
      source_page: "/composer",
      consent: true,
    },
    p_ip_hash: await ipHash(),
  });
  if (error) return dbError(error);
  return { ok: true, message: "Merci ! Votre composition a été transmise à la boutique. Elle n'est pas encore confirmée : nous vous recontactons pour la valider." };
}
