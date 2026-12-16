import { AuthCard, LoginForm } from "@/components/admin/AuthForms";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Connexion" };

const ERRORS: Record<string, string> = {
  inactif: "Votre compte n'est pas encore activé. Contactez un administrateur.",
  config: "Supabase n'est pas configuré (variables d'environnement manquantes).",
  lien: "Ce lien a expiré ou a déjà été utilisé. Demandez-en un nouveau.",
};

export default async function LoginPage({ searchParams }: PageProps<"/admin/connexion">) {
  const sp = await searchParams;
  const err = typeof sp.erreur === "string" ? ERRORS[sp.erreur] : !isSupabaseConfigured ? ERRORS.config : undefined;
  return (
    <AuthCard title="Connexion">
      {err ? <p role="alert" className="mb-4 rounded-sm border border-champagne/50 bg-champagne/10 px-3 py-2 text-sm">{err}</p> : null}
      <LoginForm next={typeof sp.suite === "string" ? sp.suite : undefined} />
    </AuthCard>
  );
}
