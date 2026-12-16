// Crée (ou promeut) le premier administrateur.
// Usage : npm run admin:create -- admin@exemple.tn "Nom Prénom"
// Le mot de passe est demandé de façon interactive (jamais en argument).
import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";
import { need } from "./_env.mjs";

const [email, ...nameParts] = process.argv.slice(2);
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Usage : npm run admin:create -- admin@exemple.tn "Nom Prénom"');
  process.exit(1);
}
const fullName = nameParts.join(" ").trim() || null;
const db = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

function ask(q) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((r) => rl.question(q, (a) => { rl.close(); r(a); }));
}

const { data: existing } = await db.from("profiles").select("id").eq("email", email.toLowerCase()).maybeSingle();
let id = existing?.id;
if (!id) {
  const password = await ask("Mot de passe (10 caractères minimum, lettres et chiffres) : ");
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) { console.error("Mot de passe trop faible."); process.exit(1); }
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName }, app_metadata: { mbm_role: "admin", mbm_active: true } });
  if (error) { console.error("Création impossible :", error.message); process.exit(1); }
  id = data.user.id;
}
const { error } = await db.from("profiles").update({ role: "admin", is_active: true, ...(fullName ? { full_name: fullName } : {}) }).eq("id", id);
if (error) { console.error("Profil non mis à jour :", error.message); process.exit(1); }
console.log(`Administrateur prêt : ${email}. Connexion : /admin/connexion`);
