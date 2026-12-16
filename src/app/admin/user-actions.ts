"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { assertStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/env";

export type UserState = { ok: boolean; message?: string };

export async function inviteUser(_: UserState, form: FormData): Promise<UserState> {
  try {
    const { db } = await assertStaff(true);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const fullName = String(form.get("full_name") ?? "").trim().slice(0, 120);
    const role = form.get("role") === "admin" ? "admin" : "editor";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "E-mail invalide." };
    const svc = adminClient();
    if (!svc) return { ok: false, message: "SUPABASE_SERVICE_ROLE_KEY n'est pas configurée sur le serveur : invitation impossible." };
    const origin = (await headers()).get("origin") || SITE_URL;
    const { data, error } = await svc.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${origin}/admin/auth/callback?suite=/admin/reinitialiser`,
      data: { full_name: fullName },
    });
    if (error) return { ok: false, message: error.message.includes("already") ? "Un compte existe déjà pour cette adresse." : error.message };
    // Le profil est créé inactif par le trigger : on l'active avec le rôle choisi (journalisé).
    const { error: upErr } = await db.from("profiles").update({ role, is_active: true, full_name: fullName || null }).eq("id", data.user.id);
    if (upErr) return { ok: false, message: "Invitation envoyée mais profil non mis à jour : " + upErr.message };
    revalidatePath("/admin/utilisateurs");
    return { ok: true, message: `Invitation envoyée à ${email}.` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function updateUser(id: string, patch: { role?: "admin" | "editor"; is_active?: boolean }) {
  const { db, profile } = await assertStaff(true);
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("Identifiant invalide.");
  const clean: Record<string, unknown> = {};
  if (patch.role === "admin" || patch.role === "editor") clean.role = patch.role;
  if (typeof patch.is_active === "boolean") clean.is_active = patch.is_active;
  if (id === profile.id && clean.is_active === false) throw new Error("Vous ne pouvez pas désactiver votre propre compte.");
  const { error } = await db.from("profiles").update(clean).eq("id", id);
  if (error) throw new Error(error.message.replace(/^.*Impossible/, "Impossible"));
  // Déconnecte immédiatement un compte désactivé
  if (clean.is_active === false) await adminClient()?.auth.admin.signOut(id).catch(() => undefined);
  revalidatePath("/admin/utilisateurs");
}

export async function updateOwnProfile(_: UserState, form: FormData): Promise<UserState> {
  try {
    const { db } = await assertStaff();
    const name = String(form.get("full_name") ?? "").trim().slice(0, 120);
    const { error } = await db.rpc("update_own_profile", { p_full_name: name });
    if (error) return { ok: false, message: error.message };
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Profil mis à jour." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
