import "server-only";
import { cache } from "react";
import { getCategories, getCollections, getFlavors, getSettings, getStores } from "@/lib/data/public";

export type NavItem = { label: string; href: string; children?: { label: string; href: string; description?: string }[] };

/** Navigation construite dynamiquement à partir du contenu publié. */
export const getNavigation = cache(async (): Promise<NavItem[]> => {
  const [settings, categories, flavors, collections, stores] = await Promise.all([
    getSettings(), getCategories(), getFlavors(), getCollections(), getStores(),
  ]);
  const menuCats = categories.filter((c) => c.show_in_menu);
  const roots = menuCats.filter((c) => !c.parent_id);
  const items: NavItem[] = [
    {
      label: "Nos créations",
      href: "/creations",
      children: [
        ...roots.map((c) => ({ label: c.name, href: `/categories/${c.slug}`, description: c.description ?? undefined })),
        { label: "Tout le catalogue", href: "/catalogue" },
      ],
    },
  ];
  if (flavors.length) items.push({ label: "Saveurs", href: "/saveurs" });
  items.push({ label: "Coffrets", href: "/coffrets" });
  if (collections.length) items.push({ label: "Collections", href: "/collections" });
  if (settings.features.events) items.push({ label: "Événements", href: "/evenements" });
  if (settings.features.corporate) items.push({ label: "Entreprises", href: "/cadeaux-entreprise" });
  if (stores.length) items.push({ label: "Boutiques", href: "/boutiques" });
  return items;
});
