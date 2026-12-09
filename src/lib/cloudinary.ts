import versions from "@/data/cloudinary-versions.json";
import { CLOUDINARY_CLOUD_NAME } from "./cloudinaryConfig";

export type CloudinaryResourceType = "image" | "video";

/**
 * Turns a file name from manifest.json into the Cloudinary public ID and delivery format.
 *
 *   "Navya saree.jpg"               -> { publicId: "Navya_saree",         format: "jpg" }
 *   "Navya dslr.JPG"                -> { publicId: "Navya_dslr",          format: "jpg" }   (extension lower-cased)
 *   "Navya cinematic 4k .mp4"       -> { publicId: "Navya_cinematic_4k",  format: "mp4" }   (trailing space dropped)
 *
 * Cloudinary stores spaces as underscores and never keeps a trailing one, and the public ID has no extension.
 * Returns null for anything that is not a plain, safe file name.
 */
export function parseMediaFile(fileName: string): { publicId: string; format: string } | null {
  const name = fileName.trim();
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return null;

  const stem = name.slice(0, dot).trim();
  const format = name.slice(dot + 1).trim().toLowerCase();
  const publicId = stem.replace(/\s+/g, "_").replace(/^_+|_+$/g, "");

  if (!publicId || !/^[A-Za-z0-9_-]+$/.test(publicId)) return null;
  if (!/^[a-z0-9]+$/.test(format)) return null;
  return { publicId, format };
}

/**
 * Public, unauthenticated Cloudinary delivery URL with an explicit version segment.
 *
 * Every asset's current version is pinned in src/data/cloudinary-versions.json. A versioned URL is a new
 * CDN cache key, so it can never be answered by an old cached 404 (an unversioned URL can). An asset that is
 * not in that file falls back to "v1", the placeholder Cloudinary's own SDK uses when the version is unknown.
 */
export function cloudinaryUrl(
  resourceType: CloudinaryResourceType,
  publicId: string,
  format: string,
): string {
  const version = (versions as Record<string, number>)[`${resourceType}/${publicId}`];
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload/v${version ?? 1}/${publicId}.${format}`;
}
