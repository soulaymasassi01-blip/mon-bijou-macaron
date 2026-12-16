"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { requestReset, signIn, updatePassword, type AuthState } from "@/app/admin/auth-actions";
import { btnPrimary, inputCls, labelCls } from "@/components/admin/ui";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={`${btnPrimary} w-full`} disabled={pending}>{pending ? "Veuillez patienter…" : children}</button>;
}
function Msg({ s }: { s: AuthState }) {
  return s.message ? <p role={s.ok ? "status" : "alert"} className={`rounded-sm border px-3 py-2 text-sm ${s.ok ? "border-pistachio-deep/30 bg-pistachio/20" : "border-[#a2343f]/30 bg-[#a2343f]/5 text-[#7d2430]"}`}>{s.message}</p> : null;
}

export function LoginForm({ next }: { next?: string }) {
  const [s, action] = useActionState(signIn, { ok: false });
  return (
    <form action={action} className="space-y-4">
      <Msg s={s} />
      <input type="hidden" name="suite" value={next ?? "/admin"} />
      <div><label htmlFor="email" className={labelCls}>E-mail</label><input key={s.email ?? ""} id="email" name="email" type="email" autoComplete="username" required defaultValue={s.email} className={inputCls} /></div>
      <div><label htmlFor="password" className={labelCls}>Mot de passe</label><input id="password" name="password" type="password" autoComplete="current-password" required className={inputCls} /></div>
      <Submit>Se connecter</Submit>
      <p className="text-center text-sm"><Link href="/admin/mot-de-passe-oublie" className="underline">Mot de passe oublié ?</Link></p>
    </form>
  );
}

export function ResetRequestForm() {
  const [s, action] = useActionState(requestReset, { ok: false });
  return (
    <form action={action} className="space-y-4">
      <Msg s={s} />
      <div><label htmlFor="email" className={labelCls}>E-mail du compte</label><input id="email" name="email" type="email" autoComplete="email" required className={inputCls} /></div>
      <Submit>Recevoir un lien de réinitialisation</Submit>
      <p className="text-center text-sm"><Link href="/admin/connexion" className="underline">Retour à la connexion</Link></p>
    </form>
  );
}

export function NewPasswordForm({ after = "/admin" }: { after?: string }) {
  const [s, action] = useActionState(updatePassword, { ok: false });
  if (s.ok) return <div className="space-y-4"><Msg s={s} /><Link href={after} className={`${btnPrimary} w-full`}>Continuer</Link></div>;
  return (
    <form action={action} className="space-y-4">
      <Msg s={s} />
      <div><label htmlFor="password" className={labelCls}>Nouveau mot de passe</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required className={inputCls} /><p className="mt-1 text-xs text-cocoa-soft">10 caractères minimum, avec lettres et chiffres.</p></div>
      <div><label htmlFor="confirm" className={labelCls}>Confirmation</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={inputCls} /></div>
      <Submit>Enregistrer le mot de passe</Submit>
    </form>
  );
}

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-3xl italic">Mon Bijou Macaron</p>
          <p className="text-[0.62rem] uppercase tracking-[0.3em] text-cocoa-soft">Administration</p>
        </div>
        <div className="rounded-sm border border-line bg-ivory p-6">
          <h1 className="mb-5 font-display text-3xl">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}
