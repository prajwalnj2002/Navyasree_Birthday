import manifest from "@/data/manifest.json";
import { mediaVersion, parseMediaFile } from "./cloudinary";

/** Files that ship with the site itself (public/): music, host voice clips, the 3D model. Same origin on purpose. */
export const publicUrl = (path: string) =>
  "/" + path.split("/").map(encodeURIComponent).join("/");

/** Photos and videos: the same-origin /api/media route, which checks the visitor's session and fetches the file from Cloudinary on the server (see src/app/api/media). */
export const mediaUrl = (path: string) =>
  "/api/media/" +
  path.split("/").map(encodeURIComponent).join("/");

/** Photos: the same route. ?v is the pinned version, so a replaced photo is never answered from an old browser cache. */
export function photoUrl(category: string, file: string): string {
  const path = mediaUrl(`images/${category}/${file}`);
  const media = parseMediaFile(file);
  // A name that cannot be mapped gives that one frame its "Photo not found" box instead of breaking the page.
  const version = media ? mediaVersion("image", media.publicId) : undefined;
  return version ? `${path}?v=${version}` : path;
}

export const BACKGROUND_VIDEO = mediaUrl(manifest.backgroundVideo);
export const CINEMATIC_VIDEO = mediaUrl(manifest.cinematicVideo);
export const MUSIC = publicUrl(manifest.music);
export const HOST_MODEL = publicUrl(manifest.hostModel) + "?rig=2";
