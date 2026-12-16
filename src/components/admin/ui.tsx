import Link from "next/link";
import { cn } from "@/lib/cn";
import { STATUS_LABEL, VERIFICATION_LABEL } from "@/lib/format";

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8">
      {back ? <Link href={back.href} className="mb-3 inline-block text-sm text-cocoa-soft hover:text-cocoa">← {back.label}</Link> : null}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-sm text-cocoa-soft">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

export function Card({ children, className, title, description }: { children: React.ReactNode; className?: string; title?: string; description?: string }) {
  return (
    <section className={cn("rounded-sm border border-line bg-ivory p-5 md:p-6", className)}>
      {title ? <h2 className="font-display text-2xl">{title}</h2> : null}
      {description ? <p className="mt-1 text-sm text-cocoa-soft">{description}</p> : null}
      <div className={title || description ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

const STATUS_STYLE: Record<string, string> = {
  published: "bg-pistachio/40 text-pistachio-deep",
  draft: "bg-[#EFE7DC] text-cocoa-soft",
  archived: "bg-cocoa/10 text-cocoa-soft",
  verifie: "bg-pistachio/40 text-pistachio-deep",
  a_valider: "bg-champagne/25 text-champagne-deep",
  source_tierce: "bg-powder/50 text-rose-deep",
  rejete: "bg-[#a2343f]/10 text-[#7d2430]",
  nouveau: "bg-rose-deep text-ivory",
  en_cours: "bg-champagne/25 text-champagne-deep",
  contacte: "bg-powder/50 text-rose-deep",
  devis_envoye: "bg-[#dfe6f0] text-[#2f4a6b]",
  traite: "bg-pistachio/40 text-pistachio-deep",
  archive: "bg-cocoa/10 text-cocoa-soft",
};

export function Badge({ value, label }: { value: string; label?: string }) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-sm px-2 py-0.5 text-[0.72rem]", STATUS_STYLE[value] ?? "bg-[#EFE7DC]")}>
      {label ?? STATUS_LABEL[value] ?? VERIFICATION_LABEL[value] ?? value}
    </span>
  );
}

export const adminBtn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-sm px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50";
export const btnPrimary = cn(adminBtn, "bg-cocoa text-ivory hover:bg-rose-deep");
export const btnSecondary = cn(adminBtn, "border border-line bg-ivory hover:border-cocoa");
export const btnDanger = cn(adminBtn, "border border-[#a2343f]/30 text-[#7d2430] hover:bg-[#a2343f]/5");
export const inputCls = "w-full rounded-sm border border-line bg-white px-3 py-2 text-[0.95rem] focus:border-cocoa focus:outline-none focus:ring-2 focus:ring-powder/50";
export const labelCls = "mb-1 block text-sm font-medium";
