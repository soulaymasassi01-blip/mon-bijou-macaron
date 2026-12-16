import { requireStaff } from "@/lib/auth";
import { Card, PageHeader } from "@/components/admin/ui";
import { OwnProfileForm } from "@/components/admin/UserForms";
import { NewPasswordForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Mon compte" };

export default async function AccountPage() {
  const me = await requireStaff();
  return (
    <>
      <PageHeader title="Mon compte" description={`${me.email} · ${me.role === "admin" ? "Administrateur" : "Éditeur"}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Profil"><OwnProfileForm name={me.full_name ?? ""} /></Card>
        <Card title="Changer de mot de passe"><NewPasswordForm after="/admin/compte" /></Card>
      </div>
    </>
  );
}
