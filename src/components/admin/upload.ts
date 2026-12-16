"use client";

import { browserClient } from "@/lib/supabase/browser";

export type CropPreset = "original" | "1:1" | "4:5" | "3:2" | "16:9";
const RATIOS: Record<Exclude<CropPreset, "original">, number> = { "1:1": 1, "4:5": 4 / 5, "3:2": 3 / 2, "16:9": 16 / 9 };

/**
 * Prépare une image dans le navigateur : recadrage éventuel (centré sur le point
 * focal), redimensionnement (2400 px max.) et compression WebP. Les SVG et les
 * vidéos sont envoyés tels quels.
 */
export async function prepareImage(file: File, opts: { crop: CropPreset; focusX: number; focusY: number; maxSize?: number; quality?: number }) {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") {
    return { blob: file as Blob, width: null as number | null, height: null as number | null, type: file.type };
  }
  const bmp = await createImageBitmap(file);
  let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
  if (opts.crop !== "original") {
    const r = RATIOS[opts.crop];
    if (sw / sh > r) {
      sw = Math.round(sh * r);
      sx = Math.round((bmp.width - sw) * opts.focusX);
    } else {
      sh = Math.round(sw / r);
      sy = Math.round((bmp.height - sh) * opts.focusY);
    }
  }
  const max = opts.maxSize ?? 2400;
  const scale = Math.min(1, max / Math.max(sw, sh));
  const w = Math.round(sw * scale), h = Math.round(sh * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Compression impossible"))), "image/webp", opts.quality ?? 0.86));
  return { blob, width: w, height: h, type: "image/webp" };
}

export async function uploadToStorage(blob: Blob, type: string, folder: string, originalName: string) {
  const ext = type === "image/webp" ? "webp" : type === "image/svg+xml" ? "svg" : type === "image/png" ? "png" : type === "image/jpeg" ? "jpg" : type === "video/mp4" ? "mp4" : type === "video/webm" ? "webm" : type === "image/avif" ? "avif" : "bin";
  const base = originalName.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "fichier";
  const path = `${folder}/${new Date().getFullYear()}/${base}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await browserClient().storage.from("media").upload(path, blob, { contentType: type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  return path;
}
