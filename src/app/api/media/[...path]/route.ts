import { NextRequest, NextResponse } from "next/server";
import { requestIsSignedIn } from "@/lib/auth";
import { mediaVersion, parseMediaFile } from "@/lib/cloudinary";
import { privateMediaConfigured, privateMediaUrl } from "@/lib/cloudinaryPrivate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IMAGE_CATEGORIES = new Set([
  "childhood",
  "school",
  "portraits",
  "reference",
  "celebrations",
  "travel",
]);

function getMediaDetails(path: string[]) {
  if (
    path.length < 2 ||
    path.some(
      (part) =>
        !part ||
        part === "." ||
        part === ".." ||
        /[\\/]/.test(part)
    )
  ) {
    return null;
  }

  const [root, ...parts] = path;
  const media = parseMediaFile(parts[parts.length - 1]);
  if (!media) return null;

  if (
    root === "images" &&
    parts.length === 2 &&
    IMAGE_CATEGORIES.has(parts[0]) &&
    ["jpg", "jpeg", "png", "webp"].includes(media.format)
  ) {
    return { ...media, resourceType: "image" as const };
  }

  if (root === "video" && parts.length === 1 && media.format === "mp4") {
    return { ...media, resourceType: "video" as const };
  }

  return null;
}

/** A resized photo is a few hundred KB. Anything bigger means Cloudinary sent the original, so it is shrunk here instead. */
const OVERSIZE_BYTES = 1_500_000;

/** Headers worth passing from Cloudinary to the browser for photos. Cloudinary's own address is never passed on. */
const PASS = ["content-type", "content-length", "last-modified"];

async function serveMedia(request: NextRequest, path: string[], method: "GET" | "HEAD") {
  const none = { "Cache-Control": "no-store" };
  // the middleware has already refused anyone who is not signed in; this is the second lock on the same door
  if (!(await requestIsSignedIn(request))) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: none });

  const media = getMediaDetails(path);
  if (!media) return NextResponse.json({ error: "Invalid media path." }, { status: 400, headers: none });
  // only the site's own photos and videos (listed in cloudinary-versions.json) are ever signed, never other files in the account
  if (mediaVersion(media.resourceType, media.publicId) === undefined) return NextResponse.json({ error: "Media not found." }, { status: 404, headers: none });
  if (!privateMediaConfigured()) return NextResponse.json({ error: "Media delivery is not set up yet." }, { status: 503, headers: none });

  // Videos are the large files (57 MB and 77 MB). Once the visitor is signed in they are sent straight from Cloudinary, so
  // none of it passes through Vercel. The address is signed and unguessable but does not expire (Cloudinary's free plan has
  // no expiring links); it is handed out only here, to signed-in visitors. Range requests and seeking go to Cloudinary.
  if (media.resourceType === "video") {
    return new Response(null, { status: 302, headers: { Location: privateMediaUrl("video", media.publicId), "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  }

  const query = request.nextUrl.searchParams;
  const width = Number(query.get("w"));
  const quality = Number(query.get("q"));
  const resize = { width: Number.isInteger(width) && width >= 16 && width <= 2048 ? width : 1080, quality: quality === 85 ? 85 : 75 };

  let upstream: Response;
  try {
    upstream = await fetch(privateMediaUrl("image", media.publicId, resize), { method, signal: request.signal, cache: "no-store" });
  } catch {
    return NextResponse.json({ error: "Could not reach the media store." }, { status: 502, headers: none });
  }
  if (upstream.status !== 200) {
    return NextResponse.json({ error: "Media not found." }, { status: upstream.status === 404 ? 404 : 502, headers: none });
  }

  const out = new Headers();
  if (method === "GET" && Number(upstream.headers.get("content-length")) > OVERSIZE_BYTES) {
    const original = Buffer.from(await upstream.arrayBuffer());
    try {
      const { default: sharp } = await import("sharp");
      const small = await sharp(original).rotate().resize({ width: resize.width, withoutEnlargement: true }).webp({ quality: resize.quality }).toBuffer();
      return new Response(new Uint8Array(small), { status: 200, headers: { "Content-Type": "image/webp", "Content-Length": String(small.length), "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "X-Media-Resize": `w${resize.width}-q${resize.quality}-webp-local` } });
    } catch {
      return new Response(new Uint8Array(original), { status: 200, headers: { "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg", "Content-Length": String(original.length), "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
    }
  }
  PASS.forEach((name) => { const v = upstream.headers.get(name); if (v) out.set(name, v); });
  if (upstream.headers.get("content-encoding")) out.delete("content-length"); // the body was decoded on the way
  out.set("Cache-Control", "private, max-age=31536000, immutable"); // the visitor's browser keeps it; no shared cache may
  out.set("X-Content-Type-Options", "nosniff");
  // what the photo was asked for, so the size can be checked from the browser's network panel
  out.set("X-Media-Resize", `w${resize.width}-q${resize.quality}-webp`);
  return new Response(method === "HEAD" ? null : upstream.body, { status: 200, headers: out });
}

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  const { path } = await context.params;
  return serveMedia(request, path, "GET");
}

export async function HEAD(
  request: NextRequest,
  context: RouteContext
) {
  const { path } = await context.params;
  return serveMedia(request, path, "HEAD");
}
