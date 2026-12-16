"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MapPin, Menu, Search, X } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { cn } from "@/lib/cn";
import type { NavItem } from "@/lib/data/nav";

type Suggestion = { slug: string; name: string; category: string | null };

export function SiteHeader({
  nav,
  logoUrl,
  brandName,
  showStores,
}: {
  nav: NavItem[];
  logoUrl: string | null;
  brandName: string;
  showStores: boolean;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
        setOpenDropdown(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const closeAll = () => {
    setMenuOpen(false);
    setSearchOpen(false);
    setOpenDropdown(null);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-colors duration-500",
        scrolled ? "bg-cream/95 backdrop-blur-md" : "bg-cream",
      )}
    >
      <div className="container-page grid h-[4.5rem] grid-cols-[1fr_auto_1fr] items-center md:h-24">
        {/* Gauche : menu mobile / navigation desktop */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="-ml-2 flex size-11 items-center justify-center lg:hidden"
            aria-label="Ouvrir le menu"
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="size-5" strokeWidth={1.4} />
          </button>
          <nav aria-label="Navigation principale" className="hidden lg:block">
            <ul className="flex items-center gap-7 text-[0.95rem]">
              {nav.slice(0, 3).map((item) => (
                <NavLink key={item.href} item={item} active={isActive(item.href)} open={openDropdown === item.href} setOpen={setOpenDropdown} />
              ))}
            </ul>
          </nav>
        </div>

        <Link href="/" aria-label={`${brandName} — accueil`} className="justify-self-center" onClick={closeAll}>
          <Logo url={logoUrl} name={brandName} />
        </Link>

        {/* Droite */}
        <div className="flex items-center justify-end gap-1 lg:gap-7">
          <nav aria-label="Navigation secondaire" className="hidden lg:block">
            <ul className="flex items-center gap-7 text-[0.95rem]">
              {nav.slice(3).map((item) => (
                <NavLink key={item.href} item={item} active={isActive(item.href)} open={openDropdown === item.href} setOpen={setOpenDropdown} />
              ))}
            </ul>
          </nav>
          <button
            type="button"
            className="flex size-11 items-center justify-center"
            aria-label="Rechercher une création"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-[1.15rem]" strokeWidth={1.4} />
          </button>
          {showStores ? (
            <Link href="/boutiques" className="hidden size-11 items-center justify-center md:flex lg:hidden" aria-label="Nos boutiques">
              <MapPin className="size-[1.15rem]" strokeWidth={1.4} />
            </Link>
          ) : null}
          <Link href="/contact" className="btn btn-primary hidden !min-h-10 !px-5 md:inline-flex">
            Nous contacter
          </Link>
        </div>
      </div>
      {/* Store rayé des boutiques */}
      <div className="awning-shade" aria-hidden>
        <div className="awning" />
      </div>

      {/* Menu mobile */}
      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            id="menu-mobile"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-50 flex flex-col bg-cream lg:hidden"
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: "-6%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: "-6%" }}
            transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <div className="container-page flex h-[4.5rem] items-center justify-between border-b border-line">
              <Logo url={logoUrl} name={brandName} className="scale-90" />
              <button type="button" className="-mr-2 flex size-11 items-center justify-center" aria-label="Fermer le menu" onClick={() => setMenuOpen(false)} autoFocus>
                <X className="size-5" strokeWidth={1.4} />
              </button>
            </div>
            <nav aria-label="Menu mobile" className="container-page flex-1 overflow-y-auto py-8">
              <ul className="space-y-1">
                <li>
                  <Link href="/" onClick={closeAll} className="block py-2 font-display text-[2.1rem]">Accueil</Link>
                </li>
                {nav.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} onClick={closeAll} className="block py-2 font-display text-[2.1rem]">
                      {item.label}
                    </Link>
                    {item.children?.length ? (
                      <ul className="mb-3 ml-1 space-y-1 border-l border-line pl-4">
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link href={c.href} onClick={closeAll} className="block py-1.5 text-sm text-cocoa-soft">
                              {c.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </nav>
            <div className="container-page border-t border-line py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <Link href="/contact" onClick={closeAll} className="btn btn-primary w-full">Nous contacter</Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>{searchOpen ? <SearchOverlay onClose={() => setSearchOpen(false)} /> : null}</AnimatePresence>
    </header>
  );
}

function NavLink({
  item,
  active,
  open,
  setOpen,
}: {
  item: NavItem;
  active: boolean;
  open: boolean;
  setOpen: (v: string | null) => void;
}) {
  const hasChildren = Boolean(item.children && item.children.length > 1);
  return (
    <li
      className="relative"
      onMouseEnter={() => hasChildren && setOpen(item.href)}
      onMouseLeave={() => hasChildren && setOpen(null)}
    >
      <Link
        href={item.href}
        className={cn("link-underline py-2", active && "!bg-[length:100%_1px]")}
        aria-current={active ? "page" : undefined}
        aria-expanded={hasChildren ? open : undefined}
        onFocus={() => hasChildren && setOpen(item.href)}
      >
        {item.label}
      </Link>
      {hasChildren && open ? (
        <div className="absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-5">
          <ul className="border border-line bg-ivory p-3 normal-case tracking-normal shadow-[0_18px_40px_-24px_rgba(67,38,77,0.35)]">
            {item.children!.map((c) => (
              <li key={c.href}>
                <Link
                  href={c.href}
                  className="block px-3 py-2.5 font-display text-xl hover:bg-cream focus-visible:bg-cream"
                  onClick={() => setOpen(null)}
                  onBlur={(e) => {
                    if (!e.currentTarget.closest("ul")?.contains(e.relatedTarget as Node)) setOpen(null);
                  }}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/recherche?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: { results: Suggestion[] }) => setResults(d.results ?? []))
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }, 160);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [q]);
  const shown = q.trim().length >= 2 ? results : [];

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Recherche"
      className="fixed inset-0 z-50 bg-cocoa/30 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <div className="bg-cream" onClick={(e) => e.stopPropagation()}>
        <form
          role="search"
          className="container-page flex items-center gap-4 py-6 md:py-10"
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
            router.push(`/catalogue?q=${encodeURIComponent(q.trim())}`);
          }}
        >
          <Search className="size-5 shrink-0" strokeWidth={1.4} aria-hidden />
          <label htmlFor="site-search" className="sr-only">Rechercher une création</label>
          <input
            ref={inputRef}
            id="site-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Un coffret, une saveur…"
            className="w-full bg-transparent font-display text-3xl placeholder:text-cocoa-soft/50 focus:outline-none md:text-5xl"
            autoComplete="off"
          />
          <button type="button" className="flex size-11 shrink-0 items-center justify-center" aria-label="Fermer la recherche" onClick={onClose}>
            <X className="size-5" strokeWidth={1.4} />
          </button>
        </form>
        {q.trim().length >= 2 ? (
          <div className="container-page pb-8" aria-live="polite">
            {shown.length ? (
              <ul className="divide-y divide-line border-t border-line">
                {shown.map((r) => (
                  <li key={r.slug}>
                    <Link href={`/produits/${r.slug}`} onClick={onClose} className="flex items-baseline justify-between gap-4 py-3 hover:text-rose-deep">
                      <span className="font-display text-2xl">{r.name}</span>
                      {r.category ? <span className="eyebrow">{r.category}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-cocoa-soft">{loading ? "Recherche…" : "Aucune création ne correspond. Appuyez sur Entrée pour ouvrir le catalogue."}</p>
            )}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
