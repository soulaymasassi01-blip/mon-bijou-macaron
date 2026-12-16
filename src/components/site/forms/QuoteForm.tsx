"use client";

import { useActionState, useState } from "react";
import { submitQuote } from "@/app/actions/public";
import { AntiSpam, Consent, Field, FormMessage, SubmitButton, SuccessPanel } from "@/components/site/forms/FormBits";
import type { FormState } from "@/lib/validation";
import { keepFormSubmit } from "@/lib/keep-form";

/** Réduit l'image côté navigateur (≤ 2000 px, JPEG) pour accélérer l'envoi mobile. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 900_000) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "inspiration.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function QuoteForm({
  type,
  eventTypes,
  productSlug,
  allowUpload,
  source,
}: {
  type: "evenement" | "entreprise" | "personnalisation";
  eventTypes: string[];
  productSlug?: string;
  allowUpload: boolean;
  source: string;
}) {
  const [state, action, isPending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const f = fd.get("inspiration");
    if (f instanceof File && f.size > 0) fd.set("inspiration", await shrink(f));
    return submitQuote(prev, fd);
  }, { ok: false });
  const [fileName, setFileName] = useState("");
  if (state.ok) return <SuccessPanel message={state.message!} />;
  const e = state.errors ?? {};
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={keepFormSubmit(action)} className="relative space-y-6" noValidate encType="multipart/form-data">
      <AntiSpam />
      <input type="hidden" name="request_type" value={type} />
      <input type="hidden" name="source" value={source} />
      {productSlug ? <input type="hidden" name="product_slug" value={productSlug} /> : null}
      <FormMessage state={state} />

      <fieldset className="space-y-6">
        <legend className="mb-2 font-display text-2xl">Vos coordonnées</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field name="full_name" label="Nom et prénom" required autoComplete="name" error={e.full_name} />
          <Field name="company" label={type === "entreprise" ? "Entreprise" : "Entreprise (le cas échéant)"} required={type === "entreprise"} autoComplete="organization" error={e.company} />
          <Field name="phone" label="Téléphone" type="tel" required autoComplete="tel" inputMode="tel" error={e.phone} />
          <Field name="email" label="E-mail" type="email" autoComplete="email" error={e.email} />
        </div>
      </fieldset>

      <fieldset className="space-y-6 border-t border-line pt-8">
        <legend className="mb-2 font-display text-2xl">Votre projet</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          {eventTypes.length ? (
            <Field name="event_type" label="Type d'événement" as="select" error={e.event_type} defaultValue="">
              <option value="">Choisir…</option>
              {eventTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              <option value="Autre">Autre</option>
            </Field>
          ) : (
            <Field name="event_type" label="Type d'événement" error={e.event_type} />
          )}
          <Field name="event_date" label="Date souhaitée" type="date" min={today} error={e.event_date} />
          <Field name="guest_count" label="Nombre d'invités" type="number" min={1} inputMode="numeric" error={e.guest_count} />
          <Field name="quantity" label="Quantité souhaitée" type="number" min={1} inputMode="numeric" error={e.quantity} hint="Nombre de macarons ou de coffrets" />
          <Field name="products_wanted" label="Produits recherchés" error={e.products_wanted} />
          <Field name="budget" label="Budget estimatif" placeholder="Ex. : 500 DT" error={e.budget} />
          <Field name="colors" label="Couleurs souhaitées" error={e.colors} />
          <Field name="customization" label="Personnalisation" placeholder="Logo, initiales, ruban…" error={e.customization} />
        </div>
        <Field name="message" label="Message" as="textarea" error={e.message} />
        {allowUpload ? (
          <div>
            <label htmlFor="f-inspiration" className="field-label">Image d&apos;inspiration (facultatif)</label>
            <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 border border-dashed border-line bg-ivory px-4 py-3 text-sm hover:border-cocoa">
              <span className="truncate text-cocoa-soft">{fileName || "Choisir une image (JPG, PNG, WebP — 4 Mo max.)"}</span>
              <span className="shrink-0 text-[0.7rem] uppercase tracking-[0.16em]">Parcourir</span>
              <input id="f-inspiration" name="inspiration" type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="sr-only" onChange={(ev) => setFileName(ev.target.files?.[0]?.name ?? "")} />
            </label>
            {e.inspiration ? <p className="mt-1.5 text-sm text-[#a2343f]">{e.inspiration}</p> : null}
          </div>
        ) : null}
      </fieldset>
      <Consent error={e.consent} />
      <p className="text-xs text-cocoa-soft">Votre demande ne constitue pas une commande : la maison vous recontacte pour établir un devis.</p>
      <SubmitButton pending={isPending}>Envoyer ma demande de devis</SubmitButton>
    </form>
  );
}
