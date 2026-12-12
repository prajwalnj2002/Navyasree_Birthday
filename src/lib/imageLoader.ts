/**
 * next/image loader. Photos come from /api/media, which resizes them on the server (Cloudinary) after checking
 * the visitor's session. Next's own optimizer is not used: it would fetch the photo without the visitor's cookie.
 */
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith("/api/media/")) return src;
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}&q=${quality ?? 75}`;
}
