// Verifies every photo, video, music and model path with EXACT (case-sensitive) names, as Vercel's Linux servers require.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, basename } from "node:path";

const warnOnly = process.argv.includes("--warn");
const m = JSON.parse(readFileSync(new URL("../src/data/manifest.json", import.meta.url), "utf8"));
const wanted = [m.music, m.backgroundVideo, m.cinematicVideo, m.originalModel, m.hostModel,
  ...Object.entries(m.photos).flatMap(([c, list]) => list.map(([f]) => `images/${c}/${f}`))];

let problems = 0;
for (const rel of wanted) {
  const full = join("public", rel);
  let names = [];
  try { names = readdirSync(dirname(full)); } catch {}
  if (!names.includes(basename(full))) {
    problems++;
    const near = names.find((n) => n.toLowerCase().replace(/\s+/g, "") === basename(full).toLowerCase().replace(/\s+/g, ""));
    console.log(`MISSING  public/${rel}` + (near ? `   <- found "${near}" (capital letters or spaces differ)` : ""));
    continue;
  }
  const mb = statSync(full).size / 1048576;
  if (mb > 100) console.log(`TOO BIG  public/${rel} is ${mb.toFixed(0)} MB. GitHub rejects files over 100 MB (see README).`);
}
// the web model must carry the joints the host animation uses; an older copy under the same name does not
try {
  const glb = readFileSync(join("public", m.hostModel));
  const nodes = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")).nodes.map((n) => n.name);
  const lacking = ["UpperArmR", "ForearmR", "HandR", "ThighL", "ShinL", "ThighR", "ShinR", "ArmGesture", "HandOpen", "HandPoint"].filter((n) => !nodes.includes(n));
  if (lacking.length) {
    problems++;
    console.log(`OLD MODEL  public/${m.hostModel} lacks ${lacking.join(", ")}.\n           Copy the newer file from the project package over it.`);
  } else console.log(`Host model has all animation joints.`);
} catch (e) { console.log(`Could not inspect public/${m.hostModel}: ${e.message}`); }
// every picture named in a Growing Years group must also be in the photo list
for (const group of m.growingGroups ?? []) for (const f of group.files)
  if (!(m.photos.school ?? []).some(([name]) => name === f)) { problems++; console.log(`NOT LISTED  "${f}" in group "${group.title}"`); }
// the host's recorded lines
for (const id of Object.keys(JSON.parse(readFileSync("scripts/host-script.json", "utf8")))) {
  const clip = JSON.parse(readFileSync(`src/data/voice/${id}.json`, "utf8"));
  if (clip.audio.startsWith("data:")) console.log(`Note: the "${id}" line still uses the older built-in audio. Add public/audio/host/${id}.mp3, then run scripts/import-voice.py ${id}.`);
  else if (!existsSync(`public${clip.audio}`)) { problems++; console.log(`MISSING  public${clip.audio}`); }
}
if (!existsSync(".env.local")) console.log("Note: no .env.local here, so wishes cannot be emailed from this computer (see .env.example).");
console.log(`\nChecked ${wanted.length} assets: ${problems} problem(s).`);
if (problems && !warnOnly) process.exit(1);
