"use client";

import { useActionState } from "react";
import { submitContact } from "@/app/actions/public";
import { AntiSpam, Consent, Field, FormMessage, SubmitButton, SuccessPanel } from "@/components/site/forms/FormBits";
import type { FormState } from "@/lib/validation";
import { keepFormSubmit } from "@/lib/keep-form";

export function ContactForm({ productSlug, productName, variant, subject }: { productSlug?: string; productName?: string; variant?: string; subject?: string }) {
  const [state, action, isPending] = useActionState<FormState, FormData>(submitContact, { ok: false });
  if (state.ok) return <SuccessPanel message={state.message!} />;
  const e = state.errors ?? {};
  const defaultSubject = subject ?? (productName ? `${productName}${variant ? ` — ${variant}` : ""}` : "");
  return (
    <form onSubmit={keepFormSubmit(action)} className="relative space-y-6" noValidate>
      <AntiSpam />
      <input type="hidden" name="source" value="/contact" />
      {productSlug ? <input type="hidden" name="product_slug" value={productSlug} /> : null}
      {variant ? <input type="hidden" name="variante" value={variant} /> : null}
      <FormMessage state={state} />
      <Field name="full_name" label="Nom et prénom" required autoComplete="name" error={e.full_name} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="phone" label="Téléphone" type="tel" autoComplete="tel" inputMode="tel" error={e.phone} />
        <Field name="email" label="E-mail" type="email" autoComplete="email" error={e.email} hint="Un téléphone ou un e-mail suffit." />
      </div>
      <Field name="subject" label="Objet" defaultValue={defaultSubject} error={e.subject} />
      <Field name="message" label="Votre message" as="textarea" required error={e.message} />
      <Consent error={e.consent} />
      <SubmitButton pending={isPending}>Envoyer le message</SubmitButton>
    </form>
  );
}
