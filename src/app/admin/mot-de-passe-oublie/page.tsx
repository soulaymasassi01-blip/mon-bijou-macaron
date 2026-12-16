import { AuthCard, ResetRequestForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Mot de passe oublié" };

export default function ForgotPage() {
  return <AuthCard title="Mot de passe oublié"><ResetRequestForm /></AuthCard>;
}
