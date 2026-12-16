"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/auth";
import { INQUIRY_STATUS_LABEL } from "@/lib/format";

const TABLE = { devis: "quote_requests", messages: "contact_messages" } as const;
export type InquiryKind = keyof typeof TABLE;

export type InquiryState = { ok: boolean; message?: string };

export async function updateInquiry(_: InquiryState, form: FormData): Promise<InquiryState> {
  try {
    const kind = String(form.get("kind")) as InquiryKind;
    const id = String(form.get("id"));
    const status = String(form.get("status"));
    const notes = String(form.get("internal_notes") ?? "").slice(0, 5000);
    if (!(kind in TABLE) || !/^[0-9a-f-]{36}$/.test(id) || !(status in INQUIRY_STATUS_LABEL)) return { ok: false, message: "Données invalides." };
    const { db } = await assertStaff();
    const patch: Record<string, unknown> = { status, internal_notes: notes || null };
    if (["traite", "devis_envoye", "contacte"].includes(status)) patch.handled_at = new Date().toISOString();
    const { error } = await db.from(TABLE[kind]).update(patch).eq("id", id);
    if (error) return { ok: false, message: "Enregistrement impossible : " + error.message };
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Demande mise à jour." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function bulkInquiryStatus(kind: InquiryKind, ids: string[], status: string) {
  const { db } = await assertStaff();
  if (!(kind in TABLE) || !(status in INQUIRY_STATUS_LABEL)) throw new Error("Données invalides.");
  const clean = ids.filter((i) => /^[0-9a-f-]{36}$/.test(i)).slice(0, 500);
  const { error } = await db.from(TABLE[kind]).update({ status }).in("id", clean);
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}

export async function deleteInquiry(kind: InquiryKind, id: string) {
  const { db } = await assertStaff(true);
  if (!(kind in TABLE)) throw new Error("Données invalides.");
  if (kind === "devis") {
    const { data } = await db.from("quote_requests").select("inspiration_path").eq("id", id).maybeSingle();
    if (data?.inspiration_path) await db.storage.from("demandes").remove([data.inspiration_path]);
  }
  const { error } = await db.from(TABLE[kind]).delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}
