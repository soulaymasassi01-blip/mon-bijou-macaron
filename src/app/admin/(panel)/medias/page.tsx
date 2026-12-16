import { requireStaff } from "@/lib/auth";
import { MediaBrowser } from "@/components/admin/MediaBrowser";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Médiathèque" };

export default async function MediaPage() {
  await requireStaff();
  return (
    <>
      <PageHeader
        title="Médiathèque"
        description="Photos et vidéos du site. Les images sont compressées (WebP) avant envoi. Renseignez toujours le texte alternatif et l'origine des droits."
      />
      <MediaBrowser mode="library" />
    </>
  );
}
