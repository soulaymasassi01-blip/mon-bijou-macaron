import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/types";

export type StaffProfile = { id: string; email: string; full_name: string | null; role: AppRole; is_active: boolean };

export const getCurrentProfile = cache(async (): Promise<StaffProfile | null> => {
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data } = await db.from("profiles").select("id,email,full_name,role,is_active").eq("id", auth.user.id).maybeSingle();
  return (data as StaffProfile) ?? null;
});

/** Pour les pages : redirige si l'utilisateur n'est pas membre actif de l'équipe. */
export async function requireStaff() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/admin/connexion");
  if (!profile.is_active) redirect("/admin/connexion?erreur=inactif");
  return profile;
}

export async function requireAdmin() {
  const profile = await requireStaff();
  if (profile.role !== "admin") redirect("/admin?erreur=droits");
  return profile;
}

/** Pour les Server Actions : lève une erreur au lieu de rediriger. */
export async function assertStaff(adminOnly = false) {
  const profile = await getCurrentProfile();
  if (!profile || !profile.is_active) throw new Error("Session expirée ou accès refusé. Reconnectez-vous.");
  if (adminOnly && profile.role !== "admin") throw new Error("Action réservée aux administrateurs.");
  const db = await serverClient();
  return { profile, db };
}
