
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function getAssets(resourceType, deliveryType) {
  const assets = [];
  let nextCursor;

  do {
    const result = await cloudinary.api.resources({
      resource_type: resourceType,
      type: deliveryType,
      max_results: 500,
      next_cursor: nextCursor,
    });

    assets.push(...result.resources);
    nextCursor = result.next_cursor;
  } while (nextCursor);

  return assets;
}

async function main() {
  const report = [];

  for (const resourceType of ["image", "video"]) {
    for (const deliveryType of ["upload", "authenticated"]) {
      const assets = await getAssets(resourceType, deliveryType);

      for (const asset of assets) {
        const folder = asset.asset_folder || "";

        const isTarget =
          resourceType === "image"
            ? folder === "public/images" ||
              folder.startsWith("public/images/")
            : folder === "public/video" ||
              folder.startsWith("public/video/");

        if (isTarget) {
          report.push({
            resource_type: resourceType,
            public_id: asset.public_id,
            folder,
            delivery_type: asset.type,
            format: asset.format,
          });
        }
      }
    }
  }

  const summary = {
    total_target_assets: report.length,
    images: report.filter(x => x.resource_type === "image").length,
    videos: report.filter(x => x.resource_type === "video").length,
    already_authenticated: report.filter(
      x => x.delivery_type === "authenticated"
    ).length,
    still_public: report.filter(
      x => x.delivery_type === "upload"
    ).length,
  };

  console.log("\nPRIVATE MEDIA INVENTORY");
  console.log(JSON.stringify(summary, null, 2));

  console.log("\nASSET DETAILS");
  console.log(JSON.stringify(report, null, 2));
}

main().catch(error => {
  console.error("Inventory failed:", error.message);
  process.exit(1);
});
