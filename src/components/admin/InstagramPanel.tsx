"use client";

import Link from "next/link";
import { useTransition } from "react";
import { createDraftFromInstagram } from "@/app/admin/actions";
import { btnPrimary, btnSecondary } from "@/components/admin/ui";

export function InstagramPanel({ postId, productId }: { postId: string; productId: string | null }) {
  const [pending, start] = useTransition();
  return (
    <section className="rounded-sm border border-line bg-ivory p-5">
      <h2 className="font-display text-2xl">Vers le catalogue</h2>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-cocoa-soft">
        <li>Importez la photo depuis vos fichiers (champ « Photo importée »).</li>
        <li>Créez un produit brouillon ou associez un produit existant.</li>
        <li>Validez nom, prix et informations, puis publiez.</li>
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        {productId ? (
          <Link href={`/admin/produits/${productId}`} className={btnSecondary}>Ouvrir le produit associé</Link>
        ) : (
          <button type="button" className={btnPrimary} disabled={pending} onClick={() => start(async () => { const r = await createDraftFromInstagram(postId); if (r && !r.ok) alert(r.message); })}>
            Créer un produit brouillon
          </button>
        )}
      </div>
    </section>
  );
}
