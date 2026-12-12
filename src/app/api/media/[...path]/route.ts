import { NextRequest, NextResponse } from "next/server";
import { requestIsSignedIn } from "@/lib/auth";
import { parseMediaFile } from "@/lib/cloudinary";
import { privateMediaConfigured, privateMediaUrl } from "@/lib/cloudinaryPrivate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // a long video streams for longer than the default limit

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

/** Headers worth passing from Cloudinary to the browser. Cloudinary's own address is never passed on. */
const PASS = ["content-type", "content-length", "content-range", "accept-ranges", "last-modified"];

async function serveMedia(request: NextRequest, path: string[], method: "GET" | "HEAD") {
  const none = { "Cache-Control": "no-store" };
  // the middleware has already refused anyone who is not signed in; this is the second lock on the same door
  if (!(await requestIsSignedIn(request))) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: none });

  const media = getMediaDetails(path);
  if (!media) return NextResponse.json({ error: "Invalid media path." }, { status: 400, headers: none });
  if (!privateMediaConfigured()) return NextResponse.json({ error: "Media delivery is not set up yet." }, { status: 503, headers: none });

  const query = request.nextUrl.searchParams;
  const width = Number(query.get("w"));
  const quality = Number(query.get("q"));
  const resize = media.resourceType === "image"
    ? { width: Number.isInteger(width) && width >= 16 && width <= 2048 ? width : 1080, quality: quality === 85 ? 85 : 75 }
    : {};

  const headers = new Headers();
  const range = request.headers.get("range");
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.set("Range", range); // lets videos start and seek quickly
  if (media.resourceType === "image") headers.set("Accept", request.headers.get("accept") ?? "image/*"); // webp or avif when the browser can

  let upstream: Response;
  try {
    upstream = await fetch(privateMediaUrl(media.resourceType, media.publicId, resize), { method, headers, signal: request.signal, cache: "no-store" });
  } catch {
    return NextResponse.json({ error: "Could not reach the media store." }, { status: 502, headers: none });
  }
  if (upstream.status !== 200 && upstream.status !== 206) {
    return NextResponse.json({ error: "Media not found." }, { status: upstream.status === 404 ? 404 : 502, headers: none });
  }

  const out = new Headers();
  PASS.forEach((name) => { const v = upstream.headers.get(name); if (v) out.set(name, v); });
  if (upstream.headers.get("content-encoding")) out.delete("content-length"); // the body was decoded on the way
  out.set("Cache-Control", media.resourceType === "image" ? "private, max-age=31536000, immutable" : "private, max-age=86400");
  out.set("Vary", "Accept, Cookie");
  out.set("X-Content-Type-Options", "nosniff");
  return new Response(method === "HEAD" ? null : upstream.body, { status: upstream.status, headers: out });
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
