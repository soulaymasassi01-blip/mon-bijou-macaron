import { requireStaff } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { mergeVitrine } from "@/lib/vitrine";
import { PageHeader } from "@/components/admin/ui";
import { VitrineEditor } from "@/components/admin/VitrineEditor";

export const metadata = { title: "Site vitrine" };

export default async function VitrinePage() {
  await requireStaff();
  const db = await serverClient();
  const { data } = await db.from("site_settings").select("value,updated_at").eq("key", "vitrine").maybeSingle();
  const stored = data?.value && typeof data.value === "object" && Object.keys(data.value).length ? data : null;
  return (
    <>
      <PageHeader
        title="Site vitrine"
        description="Tout le contenu de la page publique : textes, photos, produits et prix, parfums, boutiques et coordonnées."
      />
      <VitrineEditor initial={mergeVitrine(data?.value)} updatedAt={stored ? (data?.updated_at as string) : null} />
    </>
  );
}
