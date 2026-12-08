import manifest from "@/data/manifest.json";

export const publicUrl = (path: string) =>
  "/" + path.split("/").map(encodeURIComponent).join("/");

export const mediaUrl = (path: string) =>
  "/api/media/" +
  path.split("/").map(encodeURIComponent).join("/");

export const BACKGROUND_VIDEO = mediaUrl(manifest.backgroundVideo);
export const CINEMATIC_VIDEO = mediaUrl(manifest.cinematicVideo);
export const MUSIC = publicUrl(manifest.music);
export const HOST_MODEL = publicUrl(manifest.hostModel) + "?rig=2";