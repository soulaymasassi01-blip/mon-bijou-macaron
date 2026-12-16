"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/auth";
import { SETTING_GROUPS } from "@/lib/admin/settings-schema";

export type SettingsState = { ok: boolean; message?: string; errors?: Record<string, string> };

const HEX = /^#[0-9a-fA-F]{6}$/;
const UUID = /^[0-9a-f-]{36}$/;

export async function saveSettings(_: SettingsState, form: FormData): Promise<SettingsState> {
  try {
    const key = String(form.get("_group"));
    const group = SETTING_GROUPS.find((g) => g.key === key);
    if (!group) return { ok: false, message: "Groupe inconnu." };
    const { db, profile } = await assertStaff(true);
    const errors: Record<string, string> = {};
    const patch: Record<string, unknown> = {};
    for (const f of group.fields) {
      const raw = String(form.get(f.name) ?? "").trim();
      const max = f.max ?? (f.type === "textarea" ? 4000 : 300);
      if (raw.length > max) { errors[f.name] = `${max} caractères maximum.`; continue; }
      switch (f.type) {
        case "bool": patch[f.name] = form.get(f.name) === "on"; break;
        case "color": if (!HEX.test(raw)) errors[f.name] = "Couleur hexadécimale attendue (#RRGGBB)."; else patch[f.name] = raw.toUpperCase(); break;
        case "media": if (raw && !UUID.test(raw)) errors[f.name] = "Média invalide."; else patch[f.name] = raw || null; break;
        case "url":
          if (raw && !/^https:\/\/[^\s]+$/i.test(raw)) errors[f.name] = "Adresse https:// attendue."; else patch[f.name] = raw; break;
        case "email":
          if (raw && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw)) errors[f.name] = "E-mail invalide."; else patch[f.name] = raw; break;
        case "tel":
          if (raw && !/^\+?[0-9 ().-]{6,25}$/.test(raw)) errors[f.name] = "Numéro invalide."; else patch[f.name] = raw; break;
        case "select":
          if (!f.options?.some((o) => o.value === raw)) errors[f.name] = "Valeur invalide."; else patch[f.name] = raw; break;
        case "list": {
          const list = raw.split(/[,\s]+/).map((s) => s.toLowerCase()).filter(Boolean);
          if (key === "locales") {
            if (list.some((l) => !["fr", "ar", "en"].includes(l))) { errors[f.name] = "Langues possibles : fr, ar, en."; break; }
            if (!list.includes("fr")) list.unshift("fr");
          }
          patch[f.name] = [...new Set(list)];
          break;
        }
        default: patch[f.name] = raw;
      }
    }
    if (key === "features" && patch.whatsapp_button) {
      const { data } = await db.from("site_settings").select("value").eq("key", "contact").maybeSingle();
      if (!(data?.value as Record<string, string> | undefined)?.whatsapp) errors.whatsapp_button = "Renseignez d'abord un numéro WhatsApp (Coordonnées).";
    }
    if (Object.keys(errors).length) return { ok: false, message: "Certains champs sont à corriger.", errors };

    const { data: existing } = await db.from("site_settings").select("value").eq("key", key).maybeSingle();
    const value = { ...((existing?.value as Record<string, unknown>) ?? {}), ...patch };
    const { error } = await db.from("site_settings").upsert({ key, value, is_public: group.isPublic, updated_by: profile.id });
    if (error) return { ok: false, message: "Enregistrement impossible : " + error.message };
    revalidatePath("/", "layout");
    return { ok: true, message: "Paramètres enregistrés." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
