"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { serverClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/env";

export type AuthState = { ok: boolean; message?: string; email?: string };

function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/admin") && !s.startsWith("//") ? s : "/admin";
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { ok: false, message: "Saisissez votre e-mail et votre mot de passe.", email };
  const db = await serverClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  // Message volontairement générique (ne révèle pas si le compte existe)
  if (error) return { ok: false, email, message: error.status === 429 ? "Trop de tentatives. Patientez quelques minutes." : "Identifiants incorrects." };
  redirect(safeNext(form.get("suite")));
}

export async function requestReset(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Adresse e-mail invalide." };
  const db = await serverClient();
  const h = await headers();
  const origin = h.get("origin") || SITE_URL;
  await db.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/admin/auth/callback?suite=/admin/reinitialiser` });
  return { ok: true, message: "Si un compte existe pour cette adresse, un e-mail de réinitialisation vient d'être envoyé." };
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 10) return { ok: false, message: "10 caractères minimum." };
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return { ok: false, message: "Utilisez au moins une lettre et un chiffre." };
  if (password !== confirm) return { ok: false, message: "Les deux mots de passe ne correspondent pas." };
  const db = await serverClient();
  const { error } = await db.auth.updateUser({ password });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Mot de passe mis à jour." };
}
