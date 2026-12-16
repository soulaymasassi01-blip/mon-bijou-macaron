import { ResourceForm } from "@/components/admin/ResourceForm";
import { PageHeader } from "@/components/admin/ui";
import { clientResource, getResource, loadFormContext } from "@/lib/admin/load";
import { requireStaff } from "@/lib/auth";

export default async function NewResourcePage({ params }: PageProps<"/admin/[resource]/nouveau">) {
  const { resource: key } = await params;
  const r = getResource(key);
  const profile = await requireStaff();
  const ctx = await loadFormContext(r, null);
  return (
    <>
      <PageHeader title={`${r.feminine ? "Nouvelle" : "Nouveau"} ${r.singular}`} back={{ href: `/admin/${r.key}`, label: r.label }} />
      <ResourceForm resource={clientResource(r)} record={null} relationOptions={ctx.relationOptions} media={ctx.media} isAdmin={profile.role === "admin"} />
    </>
  );
}
