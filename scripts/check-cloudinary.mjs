// Requests every photo and video exactly as the website does and reports the HTTP status. No password or API key needed.
//   npm run check-media
// Keep the file-name rule in step with src/lib/cloudinary.ts.
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../src/data/manifest.json", import.meta.url), "utf8"));
const versions = JSON.parse(readFileSync(new URL("../src/data/cloudinary-versions.json", import.meta.url), "utf8"));
const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "cqdvvao2";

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
  const url = `https://res.cloudinary.com/${cloud}/${item.type}/upload/v${version ?? 1}/${p.publicId}.${p.format}`;
  try {
    const res = await fetch(url, { method: "HEAD" });
    const ok = res.ok;
    if (!ok) bad++;
    console.log(`${ok ? "OK  " : "FAIL"} ${res.status}  ${item.label}${version ? "" : "   (no pinned version, using v1)"}${ok ? "" : `\n          ${url}`}`);
  } catch (e) {
    bad++;
    console.log(`FAIL ---  ${item.label}  (${e.message})`);
  }
}
console.log(`\n${items.length - bad} of ${items.length} reachable.`);
if (bad) {
  console.log("If some fail, run `npm run sync-versions` (needs the Cloudinary keys in .env.local) and check again.");
  process.exit(1);
}
