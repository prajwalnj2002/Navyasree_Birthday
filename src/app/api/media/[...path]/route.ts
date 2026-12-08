
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  secure: true,
});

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
  const filename = parts[parts.length - 1];
  const extension = filename.split(".").pop()?.toLowerCase();

  if (!extension || !/^[a-z0-9]+$/.test(extension)) {
    return null;
  }

  const publicId = filename
    .replace(/\.[^.]+$/, "")
    .replace(/\s+/g, "_")
    .replace(/_+$/, "");

  if (!/^[A-Za-z0-9_-]+$/.test(publicId)) {
    return null;
  }

  if (
    root === "images" &&
    parts.length === 2 &&
    IMAGE_CATEGORIES.has(parts[0]) &&
    ["jpg", "jpeg", "png", "webp"].includes(extension)
  ) {
    return {
      publicId,
      resourceType: "image" as const,
      format: extension,
    };
  }

  if (
    root === "video" &&
    parts.length === 1 &&
    extension === "mp4"
  ) {
    return {
      publicId,
      resourceType: "video" as const,
      format: extension,
    };
  }

  return null;
}

async function serveMedia(path: string[]) {
  const media = getMediaDetails(path);

  if (!media) {
    return NextResponse.json(
      { error: "Invalid media path." },
      { status: 400 }
    );
  }

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return NextResponse.json(
      { error: "Cloudinary is not configured." },
      { status: 503 }
    );
  }

  const publicUrl = cloudinary.url(media.publicId, {
    resource_type: media.resourceType,
    type: "upload",
    secure: true,
    format: media.format,
  });

  return NextResponse.redirect(publicUrl, 307);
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
