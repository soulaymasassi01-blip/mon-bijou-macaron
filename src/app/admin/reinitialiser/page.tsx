import { AuthCard, NewPasswordForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Nouveau mot de passe" };

export default function ResetPage() {
  return <AuthCard title="Nouveau mot de passe"><NewPasswordForm /></AuthCard>;
}
