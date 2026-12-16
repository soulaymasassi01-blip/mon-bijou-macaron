import { SUPABASE_URL } from "@/lib/env";
import type { Media } from "@/lib/types";

export function mediaUrl(media: Pick<Media, "bucket" | "path" | "public_url"> | null | undefined): string | null {
  if (!media) return null;
  if (media.public_url) return media.public_url;
  if (!SUPABASE_URL) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/${media.bucket}/${media.path.split("/").map(encodeURIComponent).join("/")}`;
}
