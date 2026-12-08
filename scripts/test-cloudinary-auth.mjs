
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
  console.error("Missing Cloudinary credentials in .env.local");
  process.exit(1);
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
});

async function main() {
  console.log("Checking the target image...");

  const result = await cloudinary.api.resource("Navya_saree", {
    resource_type: "image",
    type: "upload",
  });

  console.log("Image found:", result.public_id);
  console.log("Current delivery type:", result.type);
  console.log("Resource type:", result.resource_type);
  console.log("Ready for authenticated conversion.");
}

main().catch((error) => {
  console.error("Cloudinary check failed:", error.message);
  process.exit(1);
});
