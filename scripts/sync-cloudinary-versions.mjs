// Reads the current version number of every private (authenticated) photo and video from your Cloudinary account and writes
// src/data/cloudinary-versions.json. Run it after you add, replace or re-upload a photo or video:
//   npm run sync-versions
// Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env.local (this computer only,
// never on Vercel, never committed). The written file contains version numbers only, no secrets.
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import { writeFileSync } from "node:fs";

dotenv.config({ path: ".env.local" });

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error("Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET in .env.local");
  process.exit(1);
}
cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET });

const FOLDERS = { image: "public/images", video: "public/video" };
const versions = {};

for (const [resourceType, folder] of Object.entries(FOLDERS)) {
  let next;
  do {
    const page = await cloudinary.api.resources({
      resource_type: resourceType,
      type: "authenticated",
      max_results: 500,
      ...(next ? { next_cursor: next } : {}),
    });
    for (const asset of page.resources) {
      const assetFolder = asset.asset_folder || "";
      if (assetFolder === folder || assetFolder.startsWith(`${folder}/`)) {
        versions[`${resourceType}/${asset.public_id}`] = asset.version;
      }
    }
    next = page.next_cursor;
  } while (next);
}

const sorted = Object.fromEntries(Object.entries(versions).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(new URL("../src/data/cloudinary-versions.json", import.meta.url), JSON.stringify(sorted, null, 2) + "\n");
console.log(`Wrote ${Object.keys(sorted).length} versions to src/data/cloudinary-versions.json`);
