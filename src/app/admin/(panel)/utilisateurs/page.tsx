import { requireAdmin } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { InviteForm, UserRowControls } from "@/components/admin/UserForms";

export const metadata = { title: "Utilisateurs" };

export default async function UsersPage() {
  const me = await requireAdmin();
  const db = await serverClient();
  const { data } = await db.from("profiles").select("id,email,full_name,role,is_active,created_at").order("created_at");
  return (
    <>
      <PageHeader title="Utilisateurs" description="Administrateurs : tous les droits (paramètres, utilisateurs, suppressions, journal). Éditeurs : contenus, médias et demandes." />
      <Card title="Inviter un membre" description="Un e-mail d'invitation permet à la personne de définir son mot de passe.">
        <InviteForm />
      </Card>
      <div className="mt-6 overflow-x-auto rounded-sm border border-line bg-ivory">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-[0.12em] text-cocoa-soft">
            <tr><th className="px-4 py-3">Membre</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3">Depuis</th><th className="px-4 py-3">Rôle et accès</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(data ?? []).map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3"><span className="font-medium">{u.full_name || "—"}</span><span className="block text-xs text-cocoa-soft">{u.email}</span></td>
                <td className="px-4 py-3"><Badge value={u.is_active ? "published" : "archived"} label={u.is_active ? "Actif" : "Inactif"} /></td>
                <td className="px-4 py-3 text-cocoa-soft">{formatDate(u.created_at, { dateStyle: "medium" })}</td>
                <td className="px-4 py-3"><UserRowControls id={u.id} role={u.role} active={u.is_active} self={u.id === me.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
