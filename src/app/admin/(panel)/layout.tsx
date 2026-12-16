import { AdminShell } from "@/components/admin/AdminShell";
import { requireStaff } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff();
  const db = await serverClient();
  const [{ count: q }, { count: m }] = await Promise.all([
    db.from("quote_requests").select("id", { count: "exact", head: true }).eq("status", "nouveau"),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "nouveau"),
  ]);
  return (
    <AdminShell profile={profile} newInquiries={(q ?? 0) + (m ?? 0)}>
      {children}
    </AdminShell>
  );
}
