import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

const PUBLIC_ADMIN = ["/admin/connexion", "/admin/mot-de-passe-oublie", "/admin/auth/callback"];

/**
 * Protège /admin : rafraîchit la session Supabase et redirige les visiteurs non
 * connectés vers la page de connexion. Le rôle (admin/éditeur, compte actif) est
 * ensuite vérifié côté serveur dans le layout et dans chaque action.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = SUPABASE_URL;
  const key = SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_ADMIN.some((p) => path.startsWith(p));

  if (!url || !key) {
    if (isPublic) return response;
    return NextResponse.redirect(new URL("/admin/connexion?erreur=config", request.url));
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();

  if (!data.user && !isPublic) {
    const login = new URL("/admin/connexion", request.url);
    login.searchParams.set("suite", path + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
