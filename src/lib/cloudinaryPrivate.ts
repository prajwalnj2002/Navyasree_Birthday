import { v2 as cloudinary } from "cloudinary";
import { mediaVersion, type CloudinaryResourceType } from "./cloudinary";
import { CLOUDINARY_CLOUD_NAME } from "./cloudinaryConfig";

/** True when the server can sign Cloudinary delivery URLs. The secret is only ever read here, on the server. */
export const privateMediaConfigured = () => Boolean(process.env.CLOUDINARY_API_SECRET);

/**
 * A signed delivery URL for an asset stored with Cloudinary's "authenticated" delivery type. Without the
 * signature Cloudinary refuses the request, and the signature can only be made with the API secret.
 * The URL is used by the server alone: /api/media fetches it and streams the result to a signed-in visitor.
 */
export function privateMediaUrl(
  resourceType: CloudinaryResourceType,
  publicId: string,
  options: { width?: number; quality?: number } = {},
): string {
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!secret) throw new Error("CLOUDINARY_API_SECRET is not set.");
  cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_secret: secret, secure: true });
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    type: "authenticated",
    sign_url: true,
    version: mediaVersion(resourceType, publicId),
    // Photos: resize, then format, then quality, each as its own step, as Cloudinary's guidance asks
    // (the earlier single step "c_limit,f_auto,q_75,w_1080" delivered photos at full size). Always WebP, as before.
    // Videos are delivered as stored.
    transformation: options.width
      ? [{ width: options.width, crop: "limit" }, { fetch_format: "webp" }, { quality: options.quality ?? 75 }]
      : undefined,
  });
}
