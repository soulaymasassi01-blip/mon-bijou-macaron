"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Boxes, CakeSlice, CalendarHeart, ExternalLink, FileClock, FolderTree, Gem, Home, Image as ImageIcon,
  Inbox, LayoutDashboard, LogOut, Megaphone, Menu, Palette, Settings, Store, Upload, User, Users, X,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/InstagramIcon";
import { cn } from "@/lib/cn";

type Item = { href: string; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; adminOnly?: boolean; badge?: number };

export function AdminShell({
  children,
  profile,
  newInquiries,
}: {
  children: React.ReactNode;
  profile: { email: string; full_name: string | null; role: string };
  newInquiries: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const groups: { title: string; items: Item[] }[] = [
    { title: "", items: [
      { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/admin/demandes", label: "Demandes clients", icon: Inbox, badge: newInquiries },
    ] },
    { title: "Catalogue", items: [
      { href: "/admin/produits", label: "Produits", icon: CakeSlice },
      { href: "/admin/categories", label: "Catégories", icon: FolderTree },
      { href: "/admin/collections", label: "Collections", icon: Gem },
      { href: "/admin/saveurs", label: "Saveurs", icon: Palette },
      { href: "/admin/coffrets", label: "Coffrets", icon: Boxes },
      { href: "/admin/occasions", label: "Occasions", icon: CalendarHeart },
    ] },
    { title: "Site", items: [
      { href: "/admin/sections", label: "Page d'accueil", icon: Home },
      { href: "/admin/annonces", label: "Annonces", icon: Megaphone },
      { href: "/admin/medias", label: "Médiathèque", icon: ImageIcon },
      { href: "/admin/instagram", label: "Instagram", icon: InstagramIcon as Item["icon"] },
      { href: "/admin/boutiques", label: "Boutiques", icon: Store },
    ] },
    { title: "Gestion", items: [
      { href: "/admin/import-export", label: "Import / export", icon: Upload },
      { href: "/admin/parametres", label: "Paramètres", icon: Settings, adminOnly: true },
      { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users, adminOnly: true },
      { href: "/admin/journal", label: "Journal", icon: FileClock, adminOnly: true },
    ] },
  ];
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Administration" className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-4">
        <Link href="/admin" className="leading-none" onClick={() => setOpen(false)}>
          <span className="block font-display text-2xl italic">Mon Bijou Macaron</span>
          <span className="text-[0.6rem] uppercase tracking-[0.3em] text-cocoa-soft">Administration</span>
        </Link>
        <button type="button" className="flex size-10 items-center justify-center lg:hidden" onClick={() => setOpen(false)} aria-label="Fermer le menu">
          <X className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g.title || "main"}>
            {g.title ? <p className="px-3 pb-1.5 text-[0.62rem] uppercase tracking-[0.2em] text-cocoa-soft">{g.title}</p> : null}
            <ul className="space-y-0.5">
              {g.items.filter((i) => !i.adminOnly || profile.role === "admin").map((i) => (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(i.href) ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-sm px-3 py-1.5 text-[0.9rem] transition-colors",
                      isActive(i.href) ? "bg-cocoa text-ivory" : "hover:bg-[#EFE7DC]",
                    )}
                  >
                    <i.icon className="size-4 shrink-0" strokeWidth={1.5} />
                    <span className="flex-1">{i.label}</span>
                    {i.badge ? <span className="rounded-full bg-rose-deep px-1.5 text-[0.7rem] text-ivory">{i.badge}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line p-2 text-sm">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-sm px-3 py-1.5 hover:bg-[#EFE7DC]">
          <ExternalLink className="size-4" strokeWidth={1.5} /> Voir le site
        </Link>
        <Link href="/admin/compte" className="flex items-center gap-3 rounded-sm px-3 py-1.5 hover:bg-[#EFE7DC]" onClick={() => setOpen(false)}>
          <User className="size-4" strokeWidth={1.5} />
          <span className="min-w-0 flex-1 truncate">{profile.full_name || profile.email}</span>
          <span className="text-[0.65rem] uppercase tracking-wider text-cocoa-soft">{profile.role === "admin" ? "Admin" : "Éditeur"}</span>
        </Link>
        <form action="/admin/deconnexion" method="post">
          <button type="submit" className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left hover:bg-[#EFE7DC]">
            <LogOut className="size-4" strokeWidth={1.5} /> Se déconnecter
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-ivory lg:block">{nav}</aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ivory px-4 py-2 lg:hidden">
        <button type="button" className="flex size-11 items-center justify-center" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" aria-expanded={open}>
          <Menu className="size-5" />
        </button>
        <span className="font-display text-xl italic">Administration</span>
        <span className="size-11" />
      </header>
      {open ? (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu d'administration">
          <div className="w-[85%] max-w-xs bg-ivory shadow-xl">{nav}</div>
          <button type="button" className="flex-1 bg-cocoa/30" aria-label="Fermer" onClick={() => setOpen(false)} />
        </div>
      ) : null}
      <main id="contenu" className="min-w-0 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
