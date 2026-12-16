import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { serverClient } from "@/lib/supabase/server";

/** Liens e-mail Supabase (invitation, réinitialisation) : PKCE (code) ou token_hash. */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const suite = url.searchParams.get("suite") ?? url.searchParams.get("next") ?? "/admin";
  const dest = suite.startsWith("/admin") && !suite.startsWith("//") ? suite : "/admin";
  const db = await serverClient();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  let ok = false;
  if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await db.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  const target = ok ? (type === "invite" || type === "recovery" ? "/admin/reinitialiser" : dest) : "/admin/connexion?erreur=lien";
  return NextResponse.redirect(new URL(target, req.url));
}
