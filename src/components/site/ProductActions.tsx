"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, MapPin, MessageCircle, Share2 } from "lucide-react";
import { formatPrice, whatsappHref } from "@/lib/format";
import type { ProductVariant } from "@/lib/types";

export function ProductActions({
  productName,
  productSlug,
  basePrice,
  variants,
  showPrices,
  whatsapp,
  whatsappTemplate,
  quoteHref,
  hasStores,
  url,
}: {
  productName: string;
  productSlug: string;
  basePrice: number | null;
  variants: ProductVariant[];
  showPrices: boolean;
  whatsapp: string | null;
  whatsappTemplate: string;
  quoteHref: string;
  hasStores: boolean;
  url: string;
}) {
  const available = variants.filter((v) => v.is_available);
  const [variantId, setVariantId] = useState(available[0]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const variant = variants.find((v) => v.id === variantId) ?? null;
  const price = variant?.price_millimes ?? basePrice;
  const label = variant ? `${productName} — ${variant.name}` : productName;
  const priceText = showPrices ? formatPrice(price) : null;

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: productName, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* partage annulé */
    }
  };

  return (
    <div>
      <p className="font-display text-[2rem] tabular-nums" aria-live="polite">{priceText ?? "Prix : nous contacter"}</p>

      {variants.length ? (
        <fieldset className="mt-8">
          <legend className="field-label">Format</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <label key={v.id} className={`cursor-pointer border px-4 py-2.5 text-sm transition-colors ${v.id === variantId ? "border-cocoa bg-cocoa text-ivory" : "border-line bg-ivory hover:border-cocoa"} ${!v.is_available ? "pointer-events-none opacity-40 line-through" : ""}`}>
                <input type="radio" name="variante" value={v.id} checked={v.id === variantId} disabled={!v.is_available} onChange={() => setVariantId(v.id)} className="sr-only" />
                {v.name}
                {showPrices && v.price_millimes != null ? <span className="ml-2 opacity-70">{formatPrice(v.price_millimes)}</span> : null}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="mt-8 flex flex-col gap-3">
        {whatsapp ? (
          <a href={whatsappHref(whatsapp, whatsappTemplate.replace("{produit}", label))} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            <MessageCircle className="size-4" strokeWidth={1.4} aria-hidden /> Se renseigner sur WhatsApp
          </a>
        ) : null}
        <Link
          href={`/contact?produit=${encodeURIComponent(productSlug)}${variant ? `&variante=${encodeURIComponent(variant.name)}` : ""}`}
          className={whatsapp ? "btn btn-outline" : "btn btn-primary"}
        >
          Se renseigner
        </Link>
        <Link href={quoteHref} className="btn btn-outline">Demander un devis</Link>
      </div>
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[0.74rem] uppercase tracking-[0.18em]">
        {hasStores ? (
          <Link href="/boutiques" className="link-underline inline-flex items-center gap-2"><MapPin className="size-4" strokeWidth={1.4} aria-hidden />Trouver une boutique</Link>
        ) : null}
        <button type="button" onClick={share} className="link-underline inline-flex items-center gap-2 uppercase">
          {copied ? <Check className="size-4" strokeWidth={1.4} aria-hidden /> : <Share2 className="size-4" strokeWidth={1.4} aria-hidden />}
          {copied ? "Lien copié" : "Partager"}
        </button>
      </div>
    </div>
  );
}
