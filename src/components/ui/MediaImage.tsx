import Image from "next/image";
import { mediaUrl } from "@/lib/media";
import type { Media } from "@/lib/types";

/** Image issue de la médiathèque, optimisée (AVIF/WebP), sans déformation. */
export function MediaImage({
  media,
  sizes,
  priority,
  className,
  fit = "cover",
}: {
  media: Media;
  sizes: string;
  priority?: boolean;
  className?: string;
  fit?: "cover" | "contain";
}) {
  const src = mediaUrl(media);
  if (!src) return null;
  if (media.kind === "video") {
    return (
      <video
        className={className}
        style={{ objectFit: fit, width: "100%", height: "100%" }}
        src={src}
        muted
        playsInline
        autoPlay
        loop
        preload="metadata"
        aria-label={media.alt_text || undefined}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={media.alt_text || ""}
      fill
      sizes={sizes}
      preload={priority}
      fetchPriority={priority ? "high" : undefined}
      className={className}
      style={{ objectFit: fit }}
      unoptimized={media.mime_type === "image/svg+xml"}
    />
  );
}
