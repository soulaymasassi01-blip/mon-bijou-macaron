import Link from "next/link";
import { MacaronArt } from "@/components/ui/MacaronArt";

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-col items-center border border-line bg-ivory/60 px-6 py-16 text-center">
      <MacaronArt className="mb-6 w-24" shell="#F0A3AE" />
      <h3 className="text-3xl">{title}</h3>
      {text ? <p className="mt-3 max-w-md text-cocoa-soft">{text}</p> : null}
      {action ? (
        <Link href={action.href} className="btn btn-outline mt-8">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
