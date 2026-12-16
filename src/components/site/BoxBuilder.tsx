"use client";

import { useActionState, useMemo, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { submitBoxRequest } from "@/app/actions/public";
import { AntiSpam, Consent, Field, FormMessage, SubmitButton, SuccessPanel } from "@/components/site/forms/FormBits";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { formatPrice } from "@/lib/format";
import type { Flavor, GiftBox } from "@/lib/types";
import type { FormState } from "@/lib/validation";
import { keepFormSubmit } from "@/lib/keep-form";

/**
 * Composition de coffret. Toutes les règles (formats, saveurs autorisées,
 * maximums, options, prix) proviennent de l'administration. Aucun prix n'est
 * calculé si les tarifs ne sont pas renseignés, et la demande n'est jamais
 * présentée comme une commande confirmée.
 */
export function BoxBuilder({ boxes, flavors, showPrices, initialSlug }: { boxes: GiftBox[]; flavors: Flavor[]; showPrices: boolean; initialSlug?: string }) {
  const [boxId, setBoxId] = useState(boxes.find((b) => b.slug === initialSlug)?.id ?? boxes[0]?.id);
  const box = boxes.find((b) => b.id === boxId)!;
  const allowed = useMemo(() => flavors.filter((f) => box.flavor_ids?.includes(f.id) && f.is_available), [box, flavors]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [options, setOptions] = useState<string[]>([]);
  const [giftMessage, setGiftMessage] = useState("");
  const [state, action, isPending] = useActionState<FormState, FormData>(submitBoxRequest, { ok: false });

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const remaining = box.capacity - total;
  const used = Object.entries(counts).filter(([, n]) => n > 0);
  const slots = used.flatMap(([id, n]) => Array.from({ length: n }, () => allowed.find((f) => f.id === id)!)).filter(Boolean);

  const canAdd = (id: string) =>
    remaining > 0 &&
    (!box.max_per_flavor || (counts[id] ?? 0) < box.max_per_flavor) &&
    (!box.max_flavors || (counts[id] ?? 0) > 0 || used.length < box.max_flavors);
  const change = (id: string, delta: number) =>
    setCounts((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + delta) }));

  // Prix affiché uniquement si toutes les composantes ont un tarif renseigné
  const chosenOptions = (box.options ?? []).filter((o) => options.includes(o.id));
  const priceParts = [box.price_millimes, ...used.map(([id, n]) => {
    const f = allowed.find((x) => x.id === id);
    return f?.extra_price_millimes ? f.extra_price_millimes * n : 0;
  }), ...chosenOptions.map((o) => o.price_millimes ?? null)];
  const price = showPrices && priceParts.every((p) => p !== null) ? priceParts.reduce<number>((a, b) => a + (b ?? 0), 0) : null;

  if (state.ok) return <SuccessPanel message={state.message!} />;
  const e = state.errors ?? {};
  const cols = box.capacity <= 6 ? 3 : box.capacity <= 12 ? 4 : box.capacity <= 24 ? 6 : 8;

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="space-y-12 lg:col-span-7">
        <section aria-labelledby="etape-1">
          <h2 id="etape-1" className="font-display text-3xl"><span className="text-champagne-deep">01.</span> Le format</h2>
          <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Format du coffret">
            {boxes.map((b) => (
              <button key={b.id} type="button" role="radio" aria-checked={b.id === boxId}
                onClick={() => { setBoxId(b.id); setCounts({}); setOptions([]); }}
                className={`border px-5 py-3 text-left transition-colors ${b.id === boxId ? "border-cocoa bg-cocoa text-ivory" : "border-line bg-ivory hover:border-cocoa"}`}>
                <span className="block font-display text-xl">{b.name}</span>
                <span className="text-xs opacity-75">{b.capacity} macarons</span>
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="etape-2">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="etape-2" className="font-display text-3xl"><span className="text-champagne-deep">02.</span> Les saveurs</h2>
            <button type="button" onClick={() => setCounts({})} className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-cocoa-soft hover:text-cocoa">
              <RotateCcw className="size-3.5" aria-hidden /> Vider
            </button>
          </div>
          <p className="mt-2 text-sm text-cocoa-soft">
            {box.max_flavors ? `Jusqu'à ${box.max_flavors} saveurs. ` : ""}
            {box.max_per_flavor ? `Maximum ${box.max_per_flavor} par saveur.` : ""}
          </p>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {allowed.map((f) => (
              <li key={f.id} className="flex items-center gap-4 py-3">
                <span className="size-8 shrink-0 rounded-full border border-cocoa/10" style={{ background: f.color_hex ?? "#E9C4C4" }} aria-hidden />
                <span className="flex-1">
                  <span className="font-display text-xl">{f.name}</span>
                  {showPrices && f.extra_price_millimes ? <span className="ml-2 text-xs text-cocoa-soft">+ {formatPrice(f.extra_price_millimes)} / pièce</span> : null}
                </span>
                <span className="flex items-center gap-1">
                  <button type="button" className="flex size-10 items-center justify-center border border-line bg-ivory disabled:opacity-30" aria-label={`Retirer un macaron ${f.name}`} disabled={!counts[f.id]} onClick={() => change(f.id, -1)}>
                    <Minus className="size-4" strokeWidth={1.4} />
                  </button>
                  <output className="w-8 text-center tabular-nums" aria-label={`Quantité ${f.name}`}>{counts[f.id] ?? 0}</output>
                  <button type="button" className="flex size-10 items-center justify-center border border-line bg-ivory disabled:opacity-30" aria-label={`Ajouter un macaron ${f.name}`} disabled={!canAdd(f.id)} onClick={() => change(f.id, 1)}>
                    <Plus className="size-4" strokeWidth={1.4} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {(box.options?.length || box.allow_message) ? (
          <section aria-labelledby="etape-3">
            <h2 id="etape-3" className="font-display text-3xl"><span className="text-champagne-deep">03.</span> La touche finale</h2>
            {box.options?.length ? (
              <ul className="mt-5 space-y-2">
                {box.options.map((o) => (
                  <li key={o.id}>
                    <label className="flex items-center gap-3">
                      <input type="checkbox" className="size-4 accent-[var(--color-cocoa)]" checked={options.includes(o.id)} onChange={(ev) => setOptions((cur) => ev.target.checked ? [...cur, o.id] : cur.filter((x) => x !== o.id))} />
                      <span>{o.name}{showPrices && o.price_millimes ? <span className="ml-2 text-sm text-cocoa-soft">+ {formatPrice(o.price_millimes)}</span> : null}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}
            {box.allow_message ? (
              <div className="mt-6">
                <label htmlFor="gift_message_input" className="field-label">Message personnalisé</label>
                <textarea id="gift_message_input" className="field" maxLength={box.message_max_length} value={giftMessage} onChange={(ev) => setGiftMessage(ev.target.value)} />
                <p className="mt-1 text-right text-xs text-cocoa-soft">{giftMessage.length} / {box.message_max_length}</p>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      <aside className="lg:col-span-5">
        <div className="sticky top-28 space-y-8">
          <div className="border border-line bg-ivory p-6">
            <p className="eyebrow">Votre coffret</p>
            <p className="mt-2 font-display text-2xl">{box.name}</p>
            <div className="mt-5 border border-champagne/50 bg-cream p-4">
              <ul className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-label={`${total} sur ${box.capacity} macarons`}>
                {Array.from({ length: box.capacity }, (_, i) => (
                  <li key={i} className="aspect-square">
                    {slots[i] ? <MacaronArt shell={slots[i].color_hex ?? "#E9C4C4"} className="size-full" title={slots[i].name} /> : <span className="block size-full rounded-full border border-dashed border-cocoa/15" />}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-sm" aria-live="polite">
              {remaining > 0 ? `Encore ${remaining} macaron${remaining > 1 ? "s" : ""} à choisir` : "Votre coffret est complet"}
            </p>
            {used.length ? <p className="mt-2 text-sm text-cocoa-soft">{used.map(([id, n]) => `${n} × ${allowed.find((f) => f.id === id)?.name}`).join(" · ")}</p> : null}
            <p className="mt-4 border-t border-line pt-4 font-display text-2xl">{price !== null ? formatPrice(price) : "Prix communiqué par la boutique"}</p>
          </div>

          <form onSubmit={keepFormSubmit(action)} className="relative space-y-5" noValidate>
            <AntiSpam />
            <input type="hidden" name="box_slug" value={box.slug} />
            <input type="hidden" name="composition" value={JSON.stringify(Object.fromEntries(used))} />
            <input type="hidden" name="options" value={options.join(",")} />
            <input type="hidden" name="gift_message" value={giftMessage} />
            <FormMessage state={state} />
            <p className="font-display text-2xl">04. Envoyer à la boutique</p>
            <Field name="full_name" label="Nom et prénom" required autoComplete="name" error={e.full_name} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field name="phone" label="Téléphone" type="tel" required autoComplete="tel" error={e.phone} />
              <Field name="email" label="E-mail" type="email" autoComplete="email" error={e.email} />
            </div>
            <Field name="event_date" label="Pour quelle date ?" type="date" min={new Date().toISOString().slice(0, 10)} error={e.event_date} />
            <Field name="message" label="Précisions" as="textarea" rows={3} error={e.message} />
            <Consent error={e.consent} />
            <p className="text-xs text-cocoa-soft">Cette demande n&apos;est pas une commande : la boutique vous recontacte pour confirmer la disponibilité et le prix.</p>
            {remaining === 0 ? <SubmitButton pending={isPending}>Envoyer ma composition</SubmitButton> : <button type="button" className="btn btn-primary w-full sm:w-auto" disabled>Complétez votre coffret</button>}
          </form>
        </div>
      </aside>
    </div>
  );
}
