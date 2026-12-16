import { Download } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { Card, PageHeader } from "@/components/admin/ui";
import { ImportExport } from "@/components/admin/ImportExport";

export const metadata = { title: "Import / export" };

const ENTITIES = [
  ["produits", "Produits"], ["categories", "Catégories"], ["collections", "Collections"], ["saveurs", "Saveurs"],
  ["coffrets", "Coffrets"], ["occasions", "Occasions"], ["boutiques", "Boutiques"],
] as const;

export default async function ImportExportPage() {
  await requireStaff();
  return (
    <>
      <PageHeader title="Import / export" description="Sauvegardez le catalogue ou mettez-le à jour en masse. Chaque import passe par un aperçu et est journalisé." />
      <div className="space-y-6">
        <Card title="Exporter" description="CSV (séparateur « ; », compatible Excel) ou JSON.">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {ENTITIES.map(([k, label]) => (
                  <tr key={k}>
                    <td className="py-2 pr-4">{label}</td>
                    <td className="py-2 text-right">
                      <a className="mr-4 inline-flex items-center gap-1 underline" href={`/admin/import-export/export?entite=${k}&format=csv`}><Download className="size-3.5" aria-hidden />CSV</a>
                      <a className="inline-flex items-center gap-1 underline" href={`/admin/import-export/export?entite=${k}&format=json`}><Download className="size-3.5" aria-hidden />JSON</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Importer"><ImportExport /></Card>
      </div>
    </>
  );
}
