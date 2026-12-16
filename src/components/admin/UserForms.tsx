"use client";

import { keepFormSubmit } from "@/components/admin/useKeepForm";
import { useActionState, useState, useTransition } from "react";
import { inviteUser, updateOwnProfile, updateUser } from "@/app/admin/user-actions";
import { btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/admin/ui";

export function InviteForm() {
  const [s, action, pending] = useActionState(inviteUser, { ok: false });
  return (
    <form onSubmit={keepFormSubmit(action)} className="grid gap-4 md:grid-cols-[1fr_1fr_160px_auto] md:items-end">
      <div><label htmlFor="inv-email" className={labelCls}>E-mail</label><input id="inv-email" name="email" type="email" required className={inputCls} /></div>
      <div><label htmlFor="inv-name" className={labelCls}>Nom</label><input id="inv-name" name="full_name" className={inputCls} /></div>
      <div><label htmlFor="inv-role" className={labelCls}>Rôle</label>
        <select id="inv-role" name="role" className={inputCls} defaultValue="editor"><option value="editor">Éditeur</option><option value="admin">Administrateur</option></select>
      </div>
      <button className={btnPrimary} disabled={pending}>{pending ? "Envoi…" : "Envoyer l'invitation"}</button>
      {s.message ? <p role={s.ok ? "status" : "alert"} className="text-sm md:col-span-4">{s.message}</p> : null}
    </form>
  );
}

export function UserRowControls({ id, role, active, self }: { id: string; role: string; active: boolean; self: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const run = (patch: Parameters<typeof updateUser>[1]) =>
    start(async () => {
      setErr("");
      try { await updateUser(id, patch); } catch (e) { setErr((e as Error).message); }
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`role-${id}`}>Rôle</label>
      <select id={`role-${id}`} defaultValue={role} disabled={pending} className="rounded-sm border border-line bg-white px-2 py-1.5 text-sm"
        onChange={(e) => run({ role: e.target.value as "admin" | "editor" })}>
        <option value="editor">Éditeur</option><option value="admin">Administrateur</option>
      </select>
      {!self ? (
        <button type="button" className={btnSecondary} disabled={pending} onClick={() => run({ is_active: !active })}>{active ? "Désactiver" : "Activer"}</button>
      ) : <span className="text-xs text-cocoa-soft">(vous)</span>}
      {err ? <p role="alert" className="w-full text-xs text-[#7d2430]">{err}</p> : null}
    </div>
  );
}

export function OwnProfileForm({ name }: { name: string }) {
  const [s, action, pending] = useActionState(updateOwnProfile, { ok: false });
  return (
    <form onSubmit={keepFormSubmit(action)} className="space-y-4">
      <div><label htmlFor="own-name" className={labelCls}>Nom affiché</label><input id="own-name" name="full_name" defaultValue={name} className={inputCls} /></div>
      <button className={btnPrimary} disabled={pending}>Enregistrer</button>
      {s.message ? <p role={s.ok ? "status" : "alert"} className="text-sm">{s.message}</p> : null}
    </form>
  );
}
