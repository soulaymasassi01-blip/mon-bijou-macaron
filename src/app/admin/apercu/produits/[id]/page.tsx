import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data/public";
import { normalizeProduct, PRODUCT_SELECT, type RawProduct } from "@/lib/data/public";
import { ProductView } from "@/components/site/ProductView";
import { STATUS_LABEL, VERIFICATION_LABEL } from "@/lib/format";

export const metadata = { title: "Aperçu", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Aperçu d'un produit (même en brouillon), réservé à l'équipe — rendu identique à la fiche publique. */
export default async function ProductPreview({ params }: PageProps<"/admin/apercu/produits/[id]">) {
  await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await serverClient();
  const [{ data }, settings] = await Promise.all([db.from("products").select(PRODUCT_SELECT).eq("id", id).maybeSingle(), getSettings()]);
  if (!data) notFound();
  const product = normalizeProduct(data as RawProduct);
  return (
    <>
      <div role="status" className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 bg-cocoa px-4 py-2 text-sm text-ivory">
        <span>Aperçu — {STATUS_LABEL[product.status] ?? product.status} · {VERIFICATION_LABEL[product.verification] ?? product.verification}. Cette page n&apos;est pas publique.</span>
        <Link href={`/admin/produits/${id}`} className="underline">Retour à l&apos;édition</Link>
      </div>
      <main>
        <ProductView product={product} related={[]} boxes={[]} settings={settings} hasStores preview />
      </main>
    </>
  );
}
