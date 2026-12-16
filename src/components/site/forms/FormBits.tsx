"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2 } from "lucide-react";
import type { FormState } from "@/lib/validation";

export function Field({
  name,
  label,
  error,
  required,
  hint,
  as = "input",
  className,
  ...rest
}: {
  name: string;
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  as?: "input" | "textarea" | "select";
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement> &
  React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = `f-${name}`;
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const common = { id, name, required, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, className: "field" };
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {required ? <span aria-hidden className="text-rose-deep"> *</span> : null}
      </label>
      {as === "textarea" ? (
        <textarea {...common} {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
      ) : as === "select" ? (
        <select {...common} {...(rest as React.SelectHTMLAttributes<HTMLSelectElement>)} />
      ) : (
        <input {...common} {...(rest as React.InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {hint ? <p id={`${id}-hint`} className="mt-1.5 text-xs text-cocoa-soft">{hint}</p> : null}
      {error ? <p id={`${id}-err`} className="mt-1.5 text-sm text-[#a2343f]">{error}</p> : null}
    </div>
  );
}

const PAGE_LOADED_AT = typeof window === "undefined" ? "" : String(Date.now());
const noopSubscribe = () => () => {};
const clientLoadedAt = () => PAGE_LOADED_AT;

/** Champs anti-robots invisibles (pot de miel + horodatage). */
export function AntiSpam() {
  // Horodatage de chargement côté client (délai minimal avant envoi). Valeur
  // contrôlée : elle survit à la réinitialisation automatique des formulaires (React 19).
  const loadedAt = useSyncExternalStore(noopSubscribe, clientLoadedAt, () => "");
  return (
    <>
      <input type="hidden" name="_t" value={loadedAt} readOnly />
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Ne pas remplir
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
    </>
  );
}

export function Consent({ error }: { error?: string }) {
  return (
    <div>
      <label className="flex items-start gap-3 text-sm text-cocoa-soft">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-[var(--color-cocoa)]" aria-invalid={error ? true : undefined} />
        <span>
          J&apos;accepte que mes informations soient utilisées pour traiter ma demande et me recontacter.{" "}
          <Link href="/confidentialite" className="underline">Politique de confidentialité</Link>
        </span>
      </label>
      {error ? <p className="mt-1.5 text-sm text-[#a2343f]">{error}</p> : null}
    </div>
  );
}

export function SubmitButton({ children, pending: forced }: { children: React.ReactNode; pending?: boolean }) {
  const status = useFormStatus();
  const pending = forced ?? status.pending;
  return (
    <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={pending} aria-busy={pending}>
      {pending ? "Envoi en cours…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`border px-4 py-3 text-sm ${state.ok ? "border-pistachio-deep/40 bg-pistachio/20" : "border-[#a2343f]/30 bg-[#a2343f]/5 text-[#7d2430]"}`}>
      {state.message}
    </p>
  );
}

export function SuccessPanel({ message, onReset }: { message: string; onReset?: () => void }) {
  return (
    <div role="status" className="flex flex-col items-center border border-line bg-ivory px-6 py-14 text-center">
      <CheckCircle2 className="size-10 text-pistachio-deep" strokeWidth={1.2} aria-hidden />
      <p className="mt-5 font-display text-3xl">Demande envoyée</p>
      <p className="mt-3 max-w-md text-cocoa-soft">{message}</p>
      {onReset ? <button type="button" onClick={onReset} className="link-underline mt-8 text-[0.74rem] uppercase tracking-[0.18em]">Envoyer une autre demande</button> : null}
    </div>
  );
}
