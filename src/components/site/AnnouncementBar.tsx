import Link from "next/link";
import type { Banner } from "@/lib/types";

export function AnnouncementBar({ banners }: { banners: Banner[] }) {
  const banner = banners[0];
  if (!banner) return null;
  const external = banner.link_href?.startsWith("http");
  return (
    <div className="bg-cocoa text-ivory" role="region" aria-label="Annonce">
      <p className="container-page flex min-h-9 flex-wrap items-center justify-center gap-x-3 py-2 text-center text-[0.74rem] tracking-[0.12em]">
        <span>{banner.message}</span>
        {banner.link_href && banner.link_label ? (
          <Link
            href={banner.link_href}
            className="link-underline uppercase text-powder"
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {banner.link_label}
          </Link>
        ) : null}
      </p>
    </div>
  );
}
