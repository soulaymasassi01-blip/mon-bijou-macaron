import Link from "next/link";
import { cn } from "@/lib/cn";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  cta,
  align = "left",
  as: Tag = "h2",
  className,
}: {
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  cta?: { label: string; href: string } | null;
  align?: "left" | "center";
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 md:flex-row md:items-end md:justify-between",
        align === "center" && "items-center text-center md:flex-col md:items-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? <p className="eyebrow mb-4">{eyebrow}</p> : null}
        <Tag className={Tag === "h1" ? "display-lg" : "display-md"}>{title}</Tag>
        {subtitle ? <p className="lead mt-4">{subtitle}</p> : null}
      </div>
      {cta ? (
        <Link href={cta.href} className="link-underline shrink-0 pb-1 text-[0.78rem] uppercase tracking-[0.18em]">
          {cta.label}
        </Link>
      ) : null}
    </div>
  );
}
