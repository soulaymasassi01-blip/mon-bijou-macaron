import { getVitrine } from "@/lib/data/vitrine";
import { renderVitrine } from "@/lib/vitrine-render";

// Page d'accueil publique (« / » est réécrit vers cette route).
// Mise en cache, puis régénérée à chaque enregistrement dans l'admin (Site vitrine).
export const dynamic = "force-static";
export const revalidate = 300;

export async function GET() {
  const html = renderVitrine(await getVitrine());
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
