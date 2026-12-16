import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { telHref } from "@/lib/format";
import type { NavItem } from "@/lib/data/nav";
import type { Settings, Store } from "@/lib/types";

export function SiteFooter({
  settings,
  nav,
  stores,
  logoUrl,
}: {
  settings: Settings;
  nav: NavItem[];
  stores: Store[];
  logoUrl: string | null;
}) {
  const c = settings.contact;
  const socials = [
    { label: "Instagram", href: c.instagram_url },
    { label: "Facebook", href: c.facebook_url },
    { label: "TikTok", href: c.tiktok_url },
  ].filter((s) => s.href);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-cocoa text-ivory">
      <div className="container-page grid gap-12 py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-4">
          <Logo url={logoUrl} name={settings.identity.brand_name} light className="!items-start" />
          {settings.identity.baseline ? <p className="mt-6 max-w-xs text-sm text-ivory/70">{settings.identity.baseline}</p> : null}
          {socials.length ? (
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.74rem] uppercase tracking-[0.18em]">
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="link-underline">{s.label}</a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <nav aria-label="Pied de page" className="md:col-span-3">
          <p className="eyebrow !text-champagne">La maison</p>
          <ul className="mt-5 space-y-2.5 text-sm text-ivory/85">
            {nav.map((n) => (
              <li key={n.href}><Link href={n.href} className="link-underline">{n.label}</Link></li>
            ))}
            {settings.features.story_page ? <li><Link href="/notre-histoire" className="link-underline">Notre histoire</Link></li> : null}
            <li><Link href="/catalogue" className="link-underline">Catalogue</Link></li>
            <li><Link href="/contact" className="link-underline">Contact</Link></li>
          </ul>
        </nav>

        <div className="md:col-span-3">
          <p className="eyebrow !text-champagne">{stores.length > 1 ? "Nos boutiques" : stores.length ? "Notre boutique" : "Nous trouver"}</p>
          {stores.length ? (
            <ul className="mt-5 space-y-5 text-sm text-ivory/85">
              {stores.map((s) => (
                <li key={s.id}>
                  <p className="font-display text-xl text-ivory">{s.name}</p>
                  <p>{[s.address_line, s.city].filter(Boolean).join(", ")}</p>
                  {s.phone ? <a href={telHref(s.phone)} className="link-underline">{s.phone}</a> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm text-ivory/70">Nos adresses seront bientôt publiées ici. En attendant, écrivez-nous.</p>
          )}
        </div>

        <div className="md:col-span-2">
          <p className="eyebrow !text-champagne">Contact</p>
          <ul className="mt-5 space-y-2.5 text-sm text-ivory/85">
            {c.phone ? <li><a href={telHref(c.phone)} className="link-underline">{c.phone}</a></li> : null}
            {c.email ? <li><a href={`mailto:${c.email}`} className="link-underline break-all">{c.email}</a></li> : null}
            <li><Link href="/contact" className="link-underline">Formulaire de contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-page flex flex-col gap-3 py-6 text-[0.72rem] tracking-[0.08em] text-ivory/60 md:flex-row md:items-center md:justify-between">
          <p>© {year} {settings.identity.brand_name}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li><Link href="/mentions-legales" className="link-underline">Mentions légales</Link></li>
            <li><Link href="/confidentialite" className="link-underline">Politique de confidentialité</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
