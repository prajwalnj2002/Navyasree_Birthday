/**
 * The Cloudinary cloud name is public: it is part of every media URL, so it is not a secret.
 * It lives in its own dependency-free file so that next.config.ts can import it too.
 * Override with NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME only if you ever move to another Cloudinary account.
 */
export const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "cqdvvao2";
