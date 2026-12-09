import { NextRequest, NextResponse } from "next/server";
import { cloudinaryUrl, parseMediaFile } from "@/lib/cloudinary";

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

function serveMedia(path: string[]) {
  const media = getMediaDetails(path);

  if (!media) {
    return NextResponse.json(
      { error: "Invalid media path." },
      { status: 400 }
    );
  }

  const response = NextResponse.redirect(
    cloudinaryUrl(media.resourceType, media.publicId, media.format),
    307
  );
  // Lets the browser and Vercel's CDN reuse the redirect instead of waking a function for every request.
  response.headers.set("Cache-Control", "public, max-age=300, s-maxage=3600");
  return response;
}

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const { path } = await context.params;
  return serveMedia(path);
}

export async function HEAD(
  _request: NextRequest,
  context: RouteContext
) {
  const { path } = await context.params;
  return serveMedia(path);
}
