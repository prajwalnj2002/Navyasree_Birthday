// Requests every photo and video the way the website's server does (private, signed URL) and reports the HTTP status.
// It also checks that the old PUBLIC url no longer works. Needs CLOUDINARY_API_SECRET in .env.local (this computer only).
//   npm run check-media
// Keep the file-name rule in step with src/lib/cloudinary.ts.
import { readFileSync } from "node:fs";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const manifest = JSON.parse(readFileSync(new URL("../src/data/manifest.json", import.meta.url), "utf8"));
const versions = JSON.parse(readFileSync(new URL("../src/data/cloudinary-versions.json", import.meta.url), "utf8"));
const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "cqdvvao2";
if (!process.env.CLOUDINARY_API_SECRET) {
  console.error("Missing CLOUDINARY_API_SECRET in .env.local");
  process.exit(1);
}
cloudinary.config({ cloud_name: cloud, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });

function parse(fileName) {
  const name = fileName.trim();
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) return null;
  const publicId = name.slice(0, dot).trim().replace(/\s+/g, "_").replace(/^_+|_+$/g, "");
  const format = name.slice(dot + 1).trim().toLowerCase();
  return publicId && /^[A-Za-z0-9_-]+$/.test(publicId) && /^[a-z0-9]+$/.test(format) ? { publicId, format } : null;
}

const items = [
  ...Object.entries(manifest.photos).flatMap(([cat, list]) => list.map(([file]) => ({ type: "image", file, label: `images/${cat}/${file}` }))),
  { type: "video", file: manifest.backgroundVideo.split("/").pop(), label: manifest.backgroundVideo },
  { type: "video", file: manifest.cinematicVideo.split("/").pop(), label: manifest.cinematicVideo },
];

let bad = 0;
for (const item of items) {
  const p = parse(item.file);
  if (!p) { bad++; console.log(`BAD NAME  ${item.label}`); continue; }
  const version = versions[`${item.type}/${p.publicId}`];
  const signed = cloudinary.url(p.publicId, { resource_type: item.type, type: "authenticated", sign_url: true, version: version ?? 1, format: p.format });
  const publicUrl = `https://res.cloudinary.com/${cloud}/${item.type}/upload/${p.publicId}.${p.format}`;
  try {
    const res = await fetch(signed, { method: "HEAD" });
    const pub = await fetch(publicUrl, { method: "HEAD" });
    const ok = res.ok;
    const leaked = pub.ok;
    if (!ok || leaked) bad++;
    console.log(`${ok ? "OK  " : "FAIL"} ${res.status}  ${item.label}${leaked ? "   !! PUBLIC COPY STILL REACHABLE" : ""}${ok ? "" : `\n          ${signed}`}`);
  } catch (e) {
    bad++;
    console.log(`FAIL ---  ${item.label}  (${e.message})`);
  }
}
console.log(`\n${items.length - bad} of ${items.length} reachable privately.`);
if (bad) {
  console.log("If some fail, run `npm run sync-versions` (needs the Cloudinary keys in .env.local) and check again.");
  process.exit(1);
}
