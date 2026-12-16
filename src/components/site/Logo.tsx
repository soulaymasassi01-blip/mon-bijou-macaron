import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Affiche le logo officiel s'il a été téléversé (Paramètres → Identité).
 * À défaut, le nom de la marque est composé typographiquement : ce n'est pas
 * un logo de substitution et il doit être remplacé par le logo officiel.
 */
export function Logo({ url, name, className, light }: { url?: string | null; name: string; className?: string; light?: boolean }) {
  if (url) {
    return (
      <span className={cn("relative block h-12 w-40 md:h-14 md:w-48", className)}>
        <Image src={url} alt={name} fill sizes="192px" style={{ objectFit: "contain" }} preload unoptimized={url.endsWith(".svg")} />
      </span>
    );
  }
  return (
    <span className={cn("flex flex-col items-center leading-none", light ? "text-ivory" : "text-cocoa", className)}>
      <span className="font-display text-[1.55rem] italic tracking-[0.01em] md:text-[1.8rem]">{name}</span>
      <span className="mt-1 text-[0.56rem] uppercase tracking-[0.42em] opacity-70">Tunisie</span>
    </span>
  );
}
