"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/auth";
import type { Media } from "@/lib/types";

const FOLDERS = ["logo", "identite", "macarons", "coffrets", "collections", "evenements", "boutiques", "bannieres", "videos", "instagram", "divers"];
const SOURCES = ["proprietaire", "instagram", "photographe", "autre"];
const RIGHTS = ["autorise", "a_verifier", "refuse"];
const MIME = ["image/webp", "image/avif", "image/jpeg", "image/png", "image/svg+xml", "video/mp4", "video/webm"];
const PAGE = 48;

export async function listMedia(params: { q?: string; folder?: string; kind?: string; page?: number }) {
  const { db } = await assertStaff();
  let query = db.from("media").select("*", { count: "exact" }).order("created_at", { ascending: false });
  if (params.folder && FOLDERS.includes(params.folder)) query = query.eq("folder", params.folder);
  if (params.kind === "image" || params.kind === "video") query = query.eq("kind", params.kind);
  if (params.q) {
    const q = params.q.replace(/[%,()]/g, " ").trim().slice(0, 60);
    if (q) query = query.or(`alt_text.ilike.%${q}%,title.ilike.%${q}%,path.ilike.%${q}%,credit.ilike.%${q}%`);
  }
  const page = Math.max(0, params.page ?? 0);
  const { data, count, error } = await query.range(page * PAGE, page * PAGE + PAGE - 1);
  if (error) throw new Error(error.message);
  return { items: (data ?? []) as Media[], total: count ?? 0, pageSize: PAGE };
}

/** Enregistre un fichier déjà déposé dans le stockage par le navigateur (session de l'utilisateur). */
export async function registerMedia(input: {
  path: string; mime_type: string; width?: number | null; height?: number | null; size_bytes?: number | null;
  folder: string; alt_text: string; title?: string; source_type: string; source_url?: string; credit?: string; rights_status: string;
}) {
  const { db, profile } = await assertStaff();
  if (!/^[a-z0-9-]+\/\d{4}\/[0-9a-z-]+\.(webp|avif|jpe?g|png|svg|mp4|webm)$/i.test(input.path)) throw new Error("Chemin de fichier invalide.");
  if (!MIME.includes(input.mime_type)) throw new Error("Type de fichier non autorisé.");
  const row = {
    bucket: "media",
    path: input.path,
    kind: input.mime_type.startsWith("video/") ? "video" : "image",
    mime_type: input.mime_type,
    width: input.width || null,
    height: input.height || null,
    size_bytes: input.size_bytes || null,
    folder: FOLDERS.includes(input.folder) ? input.folder : "divers",
    alt_text: input.alt_text.trim().slice(0, 300),
    title: input.title?.trim().slice(0, 160) || null,
    source_type: SOURCES.includes(input.source_type) ? input.source_type : "proprietaire",
    source_url: input.source_url?.trim().slice(0, 500) || null,
    credit: input.credit?.trim().slice(0, 160) || null,
    rights_status: RIGHTS.includes(input.rights_status) ? input.rights_status : "a_verifier",
    created_by: profile.id,
  };
  const { data, error } = await db.from("media").insert(row).select("*").single();
  if (error) throw new Error(error.message);
  revalidatePath("/admin/medias");
  return data as Media;
}

export async function updateMedia(id: string, patch: { alt_text?: string; title?: string; folder?: string; source_type?: string; source_url?: string; credit?: string; rights_status?: string; tags?: string }) {
  const { db } = await assertStaff();
  const row: Record<string, unknown> = {};
  if (patch.alt_text !== undefined) row.alt_text = patch.alt_text.trim().slice(0, 300);
  if (patch.title !== undefined) row.title = patch.title.trim().slice(0, 160) || null;
  if (patch.folder && FOLDERS.includes(patch.folder)) row.folder = patch.folder;
  if (patch.source_type && SOURCES.includes(patch.source_type)) row.source_type = patch.source_type;
  if (patch.source_url !== undefined) row.source_url = patch.source_url.trim().slice(0, 500) || null;
  if (patch.credit !== undefined) row.credit = patch.credit.trim().slice(0, 160) || null;
  if (patch.rights_status && RIGHTS.includes(patch.rights_status)) row.rights_status = patch.rights_status;
  if (patch.tags !== undefined) row.tags = patch.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 20);
  const { error } = await db.from("media").update(row).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteMedia(id: string) {
  const { db } = await assertStaff();
  const { data: m } = await db.from("media").select("bucket,path").eq("id", id).single();
  if (!m) throw new Error("Média introuvable.");
  const { error } = await db.from("media").delete().eq("id", id);
  if (error) throw new Error(error.code === "23503" ? "Ce média est encore utilisé." : error.message);
  await db.storage.from(m.bucket).remove([m.path]);
  revalidatePath("/", "layout");
  return { ok: true };
}
