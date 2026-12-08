
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import fs from "node:fs/promises";

dotenv.config({ path: ".env.local" });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const TARGETS = [
  { resourceType: "image", folder: "public/images" },
  { resourceType: "video", folder: "public/video" },
];

async function getAssets(resourceType, deliveryType) {
  const assets = [];
  let nextCursor;

  do {
    const result = await cloudinary.api.resources({
      resource_type: resourceType,
      type: deliveryType,
      max_results: 500,
      ...(nextCursor ? { next_cursor: nextCursor } : {}),
    });

    assets.push(...result.resources);
    nextCursor = result.next_cursor;
  } while (nextCursor);

  return assets;
}

function isTargetFolder(asset, folder) {
  const assetFolder = asset.asset_folder || "";
  return assetFolder === folder || assetFolder.startsWith(`${folder}/`);
}

async function main() {
  const confirmed = process.argv.includes("--confirm");

  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    throw new Error("Cloudinary credentials are missing from .env.local");
  }

  const pending = [];
  const alreadyPrivate = [];

  for (const target of TARGETS) {
    const [publicAssets, privateAssets] = await Promise.all([
      getAssets(target.resourceType, "upload"),
      getAssets(target.resourceType, "authenticated"),
    ]);

    pending.push(
      ...publicAssets
        .filter((asset) => isTargetFolder(asset, target.folder))
        .map((asset) => ({
          publicId: asset.public_id,
          resourceType: target.resourceType,
          folder: asset.asset_folder,
        }))
    );

    alreadyPrivate.push(
      ...privateAssets
        .filter((asset) => isTargetFolder(asset, target.folder))
        .map((asset) => ({
          publicId: asset.public_id,
          resourceType: target.resourceType,
          folder: asset.asset_folder,
        }))
    );
  }

  console.log("\nCLOUDINARY MIGRATION CHECK");
  console.log("Already authenticated:", alreadyPrivate.length);
  console.log("Assets to convert:", pending.length);

  if (pending.length !== 46 || alreadyPrivate.length !== 1) {
    throw new Error(
      `Expected 46 public and 1 authenticated assets. Found ${pending.length} and ${alreadyPrivate.length}. No conversion started.`
    );
  }

  console.log("\nASSETS TO CONVERT");

  for (const asset of pending) {
    console.log(
      `${asset.resourceType} | ${asset.folder} | ${asset.publicId}`
    );
  }

  if (!confirmed) {
    console.log("\nDRY RUN: No assets were changed.");
    console.log("After reviewing, run with --confirm to convert.");
    return;
  }

  const results = [];

  for (const asset of pending) {
    try {
      const result = await cloudinary.uploader.rename(
        asset.publicId,
        asset.publicId,
        {
          resource_type: asset.resourceType,
          type: "upload",
          to_type: "authenticated",
          invalidate: true,
        }
      );

      const success = result.type === "authenticated";

      results.push({
        publicId: asset.publicId,
        resourceType: asset.resourceType,
        status: success ? "SUCCESS" : "CHECK",
        deliveryType: result.type,
      });

      console.log(
        `${success ? "SUCCESS" : "CHECK"}: ${asset.publicId}`
      );
    } catch (error) {
      results.push({
        publicId: asset.publicId,
        resourceType: asset.resourceType,
        status: "FAILED",
        error: error.message,
      });

      console.error(`FAILED: ${asset.publicId} - ${error.message}`);
    }
  }

  await fs.writeFile(
    "cloudinary-migration-report.json",
    JSON.stringify(results, null, 2)
  );

  console.log("\nMIGRATION SUMMARY");
  console.log("Attempted:", results.length);
  console.log(
    "Successful:",
    results.filter((item) => item.status === "SUCCESS").length
  );
  console.log(
    "Failed:",
    results.filter((item) => item.status === "FAILED").length
  );
  console.log("Report: cloudinary-migration-report.json");
}

main().catch((error) => {
  console.error("\nMigration stopped:", error.message);
  process.exit(1);
});
