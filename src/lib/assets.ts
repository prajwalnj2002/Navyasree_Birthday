import manifest from "@/data/manifest.json";
import { cloudinaryUrl, parseMediaFile } from "./cloudinary";

/** Files that ship with the site itself (public/): music, host voice clips, the 3D model. Same origin on purpose. */
export const publicUrl = (path: string) =>
  "/" + path.split("/").map(encodeURIComponent).join("/");

/** Videos: same-origin /api/media route, which redirects to Cloudinary (see src/app/api/media). */
export const mediaUrl = (path: string) =>
  "/api/media/" +
  path.split("/").map(encodeURIComponent).join("/");

/**
 * Photos: the direct Cloudinary URL. next/image cannot use /api/media for photos, because its optimizer does not
 * follow that route's redirect (it answers 400 and the page shows "Photo not found").
 */
export function photoUrl(category: string, file: string): string {
  const media = parseMediaFile(file);
  // A name that cannot be mapped gives that one frame its "Photo not found" box instead of breaking the page.
  if (!media) return mediaUrl(`images/${category}/${file}`);
  return cloudinaryUrl("image", media.publicId, media.format);
}

export const BACKGROUND_VIDEO = mediaUrl(manifest.backgroundVideo);
export const CINEMATIC_VIDEO = mediaUrl(manifest.cinematicVideo);
export const MUSIC = publicUrl(manifest.music);
export const HOST_MODEL = publicUrl(manifest.hostModel) + "?rig=2";
